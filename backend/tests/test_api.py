"""/api/v1 端點測試（使用 seed_data 的實際內容）。"""

import httpx
import pytest


async def test_health(client: httpx.AsyncClient) -> None:
    res = await client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


async def test_menu_default_lang_is_tw(client: httpx.AsyncClient) -> None:
    res = await client.get("/api/v1/menu")
    assert res.status_code == 200
    menu = res.json()
    assert [item["path"] for item in menu] == [
        "/about",
        "/performance_and_benefits",
        "/project_sites",
        "/product",
        "/state-of-the-art",
        "/contact",
        "/download",
    ]
    about = menu[0]
    assert about["label"] == "關於基鼎"
    assert [c["path"] for c in about["children"]] == [
        "/about/about-about",
        "/about/about-state-of-the-art",
        "/about/about-wanted",
    ]
    # 非分類節點不輸出 children
    assert "children" not in menu[1]


async def test_menu_en_keeps_line_break(client: httpx.AsyncClient) -> None:
    menu = (await client.get("/api/v1/menu", params={"lang": "en"})).json()
    assert menu[1]["label"] == "PERFORMANCE\n& BENEFITS"


@pytest.mark.parametrize("lang", ["tw", "en", "cn"])
async def test_page_about(client: httpx.AsyncClient, lang: str) -> None:
    res = await client.get("/api/v1/page", params={"path": "/about/about-about", "lang": lang})
    assert res.status_code == 200
    body = res.json()
    assert body["path"] == "/about/about-about"
    assert body["lang"] == lang
    assert set(body) == {
        "path",
        "lang",
        "title",
        "documentTitle",
        "description",
        "breadcrumb",
        "html",
    }
    assert body["html"].startswith("<")


async def test_home_page(client: httpx.AsyncClient) -> None:
    res = await client.get("/api/v1/page", params={"path": "/"})
    assert res.status_code == 200
    assert res.json()["lang"] == "tw"


async def test_en_wanted_is_404_like_original(client: httpx.AsyncClient) -> None:
    res = await client.get("/api/v1/page", params={"path": "/about/about-wanted", "lang": "en"})
    assert res.status_code == 404
    res = await client.get("/api/v1/page", params={"path": "/about/about-wanted", "lang": "tw"})
    assert res.status_code == 200


async def test_unknown_page_404(client: httpx.AsyncClient) -> None:
    res = await client.get("/api/v1/page", params={"path": "/nope"})
    assert res.status_code == 404


@pytest.mark.parametrize(
    "params",
    [{"path": "/about", "lang": "jp"}, {"path": "about"}, {"path": "/../etc"}, {}],
)
async def test_invalid_params_422(client: httpx.AsyncClient, params: dict[str, str]) -> None:
    res = await client.get("/api/v1/page", params=params)
    assert res.status_code == 422


async def test_page_list(client: httpx.AsyncClient) -> None:
    tw = (await client.get("/api/v1/pages")).json()
    en = (await client.get("/api/v1/pages", params={"lang": "en"})).json()
    assert tw["lang"] == "tw"
    assert len(tw["paths"]) == 15
    assert "/" in tw["paths"]
    assert set(tw["paths"]) - set(en["paths"]) == {"/about/about-wanted"}
