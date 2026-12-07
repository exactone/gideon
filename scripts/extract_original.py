# /// script
# requires-python = ">=3.12"
# dependencies = ["beautifulsoup4>=4.12"]
# ///
"""從 reference/original-site 快照擷取各頁內容，輸出成前端（及之後 DB seed）使用的 JSON。

用法（repo 根目錄）：
    uv run scripts/extract_original.py

輸出：frontend/content/pages/{lang}/{name}.json
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from urllib.parse import parse_qsl, unquote, urlencode, urlsplit

from bs4 import BeautifulSoup, Tag

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "reference" / "original-site" / "html"
OUT = ROOT / "frontend" / "content" / "pages"

LANGS = ("tw", "en", "cn")
ORIGIN = "https://www.act-gideon.com.tw"

# 首頁與聯絡我們版面特殊，另外處理；其餘頁面以通用內容頁呈現
SKIP = {"index", "contact"}

# 含空白的目錄改為小寫加連字號（與 frontend/public 的實際路徑一致）
DIR_RENAMES = {
    "/proimage/images/PROJECT SITES/": "/proimage/images/project-sites/",
    "/proimage/images/STATE OF THE ART/": "/proimage/images/state-of-the-art/",
}


def rename_asset(path: str) -> str:
    decoded = unquote(path)
    for old, new in DIR_RENAMES.items():
        if decoded.startswith(old):
            return new + decoded[len(old) :]
    return path


def is_asset(path: str) -> bool:
    return path.startswith(("/proimage/", "/images/")) or bool(
        re.search(
            r"\.(pdf|jpe?g|png|gif|svg|webp|docx?|xlsx?|zip)$", path, re.IGNORECASE
        )
    )


def normalize_href(href: str, lang: str) -> str:
    """把原站連結轉成本站路徑：去掉網域、資產路徑改名、頁面連結統一帶 ?lang=。"""
    if not href or href.startswith(("#", "mailto:", "tel:", "javascript:")):
        return href
    parts = urlsplit(href)
    if parts.netloc and parts.netloc != "www.act-gideon.com.tw":
        return href  # 外部連結（Google Maps、GTUT 等）保留
    path = parts.path or "/"
    if not path.startswith("/"):
        # 原站有少數相對連結（例：performance_and_benefits?lang=tw），視為根目錄路徑
        path = "/" + path
    if is_asset(path):
        return rename_asset(path)
    query = dict(parse_qsl(parts.query))
    # 英文版原站不帶 lang 參數；本站預設為 tw，所以英文連結要明確帶 lang=en
    query["lang"] = "en" if lang == "en" else query.get("lang", lang)
    return f"{path}?{urlencode(query)}"


def clean_html(node: Tag, lang: str) -> str:
    for img in node.find_all("img"):
        if img.get("data-original"):
            img["src"] = img["data-original"]
            del img["data-original"]
        if img.get("src"):
            img["src"] = rename_asset(img["src"].replace(ORIGIN, ""))
        classes = [c for c in img.get("class", []) if c != "lazy"]
        if classes:
            img["class"] = classes
        elif img.has_attr("class"):
            del img["class"]
    for a in node.find_all("a"):
        if a.get("href") is not None:
            a["href"] = normalize_href(a["href"], lang)
    for el in node.find_all(attrs={"onclick": True}):
        del el["onclick"]
    # 原站快照中 owl carousel 被 JS 寫入固定寬度與位移，移除以免破壞響應式版面
    for el in node.select(".owl-stage, .owl-item"):
        if el.has_attr("style"):
            del el["style"]
    html = str(node)
    return re.sub(r"\n\s*\n+", "\n", html).strip()


def text(el: Tag | BeautifulSoup | None) -> str:
    return " ".join(el.get_text(" ").split()) if el else ""


def extract(path: Path, lang: str) -> dict[str, object] | None:
    # 原站有不合法的 `</br>`：瀏覽器視為 <br>，但 html.parser 會丟掉，造成區塊間距消失
    source = re.sub(
        r"</br\s*>", "<br/>", path.read_text(encoding="utf-8"), flags=re.IGNORECASE
    )
    soup = BeautifulSoup(source, "html.parser")
    if soup.find("div", id="content") is None:
        return None  # 例：英文版 about-wanted 為 404
    content = soup.find("div", id="content")
    # 標題中的 <br> 保留為換行（例：最先進技術<br>基鼎極低氮氧化物燃燒器）
    title = ""
    h1 = content.find("h1")
    if h1 is not None:
        lines = h1.decode_contents().split("<br/>")
        title = "\n".join(text(BeautifulSoup(line, "html.parser")) for line in lines)

    breadcrumb = []
    for li in content.select("ul.breadcrumb li"):
        a = li.find("a")
        breadcrumb.append(
            {"label": text(li), "href": normalize_href(a["href"], lang) if a else None}
        )

    desc = soup.find("meta", attrs={"name": "description"})
    route = "/" + path.stem.replace("__", "/")
    return {
        "path": route,
        "lang": lang,
        "title": title,
        "documentTitle": text(soup.find("title")),
        "description": desc["content"].strip() if desc and desc.get("content") else "",
        "breadcrumb": breadcrumb,
        # 整個 #content 區塊（含標題、麵包屑）原樣保留；各頁外框結構不一致，不拆解
        "html": clean_html(content, lang),
    }


def main() -> None:
    count = 0
    for lang in LANGS:
        out_dir = OUT / lang
        out_dir.mkdir(parents=True, exist_ok=True)
        for src in sorted((SRC / lang).glob("*.html")):
            if src.stem in SKIP:
                continue
            page = extract(src, lang)
            if page is None:
                print(f"skip {lang}/{src.stem}（原站無此頁）")
                continue
            (out_dir / f"{src.stem}.json").write_text(
                json.dumps(page, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
            )
            count += 1
    print(f"wrote {count} pages to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
