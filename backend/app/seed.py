"""把 seed_data/ 的選單與頁面內容匯入資料庫；可重複執行（upsert）。

用法（backend/ 內）：
    uv run python -m app.seed
"""

import asyncio
import json
from pathlib import Path
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_engine, get_sessionmaker
from app.models import LANGS, MenuItem, MenuItemTranslation, Page, PageTranslation

SEED_DIR = Path(__file__).resolve().parent.parent / "seed_data"
HOME_FILE = "index"


def page_path(file: Path) -> str:
    """`about__about-about.json` → `/about/about-about`；`index.json` → `/`。"""
    if file.stem == HOME_FILE:
        return "/"
    return "/" + file.stem.replace("__", "/")


async def upsert_menu(
    session: AsyncSession, items: list[dict[str, Any]], parent_id: int | None = None
) -> None:
    for order, item in enumerate(items):
        stmt = insert(MenuItem).values(path=item["path"], parent_id=parent_id, sort_order=order)
        stmt = stmt.on_conflict_do_update(
            index_elements=[MenuItem.path],
            set_={"parent_id": stmt.excluded.parent_id, "sort_order": stmt.excluded.sort_order},
        ).returning(MenuItem.id)
        item_id = (await session.execute(stmt)).scalar_one()

        for lang, label in item["label"].items():
            t = insert(MenuItemTranslation).values(menu_item_id=item_id, lang=lang, label=label)
            await session.execute(
                t.on_conflict_do_update(
                    index_elements=[MenuItemTranslation.menu_item_id, MenuItemTranslation.lang],
                    set_={"label": t.excluded.label},
                )
            )
        await upsert_menu(session, item.get("children", []), item_id)


async def upsert_page(session: AsyncSession, data: dict[str, Any]) -> None:
    stmt = insert(Page).values(path=data["path"])
    # DO UPDATE（而非 DO NOTHING）才能讓 RETURNING 在既有列也回傳 id
    stmt = stmt.on_conflict_do_update(
        index_elements=[Page.path], set_={"path": stmt.excluded.path}
    ).returning(Page.id)
    page_id = (await session.execute(stmt)).scalar_one()

    values = {
        "title": data["title"],
        "document_title": data["documentTitle"],
        "description": data["description"],
        "breadcrumb": data["breadcrumb"],
        "html": data["html"],
    }
    t = insert(PageTranslation).values(page_id=page_id, lang=data["lang"], **values)
    cols = PageTranslation.__table__.c
    await session.execute(
        t.on_conflict_do_update(
            index_elements=[PageTranslation.page_id, PageTranslation.lang],
            set_={**{k: t.excluded[k] for k in values}, "updated_at": func.now()},
            # 內容沒變就不更新，updated_at 才有意義
            where=or_(
                *(cols[k].is_distinct_from(t.excluded[k]) for k in values),
            ),
        )
    )


async def seed(session: AsyncSession, seed_dir: Path = SEED_DIR) -> int:
    """匯入全部資料並回傳頁面數；只新增 / 更新，不刪除資料庫中多出來的列。"""
    menu = json.loads((seed_dir / "menu.json").read_text(encoding="utf-8"))
    await upsert_menu(session, menu)

    count = 0
    for lang in LANGS:
        for file in sorted((seed_dir / "pages" / lang).glob("*.json")):
            data = json.loads(file.read_text(encoding="utf-8"))
            if data["path"] != page_path(file) or data["lang"] != lang:
                raise ValueError(f"{file} 的 path / lang 與檔名不符")
            await upsert_page(session, data)
            count += 1
    await session.commit()
    return count


async def main() -> None:
    async with get_sessionmaker()() as session:
        count = await seed(session)
        pages = len((await session.execute(select(Page.id))).all())
    await get_engine().dispose()
    print(f"seeded {count} page translations ({pages} pages)")


if __name__ == "__main__":
    asyncio.run(main())
