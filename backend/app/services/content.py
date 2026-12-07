"""頁面與選單的查詢邏輯。"""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import MenuItem, MenuItemTranslation, Page, PageTranslation
from app.schemas import BreadcrumbItem, Lang, MenuNode, PageContent


async def get_page(session: AsyncSession, path: str, lang: Lang) -> PageContent | None:
    row = (
        await session.execute(
            select(PageTranslation)
            .join(Page)
            .where(Page.path == path, PageTranslation.lang == lang)
        )
    ).scalar_one_or_none()
    if row is None:
        return None
    return PageContent(
        path=path,
        lang=lang,
        title=row.title,
        document_title=row.document_title,
        description=row.description,
        breadcrumb=[BreadcrumbItem.model_validate(item) for item in row.breadcrumb],
        html=row.html,
    )


async def list_page_paths(session: AsyncSession, lang: Lang) -> list[str]:
    result = await session.execute(
        select(Page.path)
        .join(PageTranslation)
        .where(PageTranslation.lang == lang)
        .order_by(Page.path)
    )
    return list(result.scalars())


async def get_menu(session: AsyncSession, lang: Lang) -> list[MenuNode]:
    """回傳選單樹；缺少該語系標籤的節點略過。"""
    rows = (
        await session.execute(
            select(MenuItem.id, MenuItem.parent_id, MenuItem.path, MenuItemTranslation.label)
            .join(MenuItemTranslation)
            .where(MenuItemTranslation.lang == lang)
            .order_by(MenuItem.sort_order, MenuItem.id)
        )
    ).all()

    children: dict[int, list[MenuNode]] = {}
    nodes: dict[int, MenuNode] = {}
    roots: list[MenuNode] = []
    for item_id, parent_id, path, label in rows:
        node = MenuNode(label=label, path=path)
        nodes[item_id] = node
        if parent_id is None:
            roots.append(node)
        else:
            children.setdefault(parent_id, []).append(node)
    for parent_id, kids in children.items():
        if parent_id in nodes:
            nodes[parent_id].children = kids
    return roots
