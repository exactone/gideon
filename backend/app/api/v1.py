"""/api/v1 路由：只做輸入驗證與回應，查詢交給 services。"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.schemas import DEFAULT_LANG, Health, Lang, MenuNode, PageContent, PageList
from app.services import content

router = APIRouter(prefix="/api/v1")

SessionDep = Annotated[AsyncSession, Depends(get_session)]
LangQuery = Annotated[Lang, Query(description="語系：tw（繁中）、en（英文）、cn（簡中）")]


@router.get("/health")
async def health(session: SessionDep) -> Health:
    await session.execute(text("SELECT 1"))
    return Health(status="ok")


@router.get("/menu", response_model_exclude_none=True)
async def menu(session: SessionDep, lang: LangQuery = DEFAULT_LANG) -> list[MenuNode]:
    return await content.get_menu(session, lang)


@router.get("/pages")
async def pages(session: SessionDep, lang: LangQuery = DEFAULT_LANG) -> PageList:
    return PageList(lang=lang, paths=await content.list_page_paths(session, lang))


@router.get("/page")
async def page(
    session: SessionDep,
    path: Annotated[
        str,
        Query(pattern=r"^/[A-Za-z0-9_/-]*$", max_length=255, description="原站路徑，首頁為 `/`"),
    ],
    lang: LangQuery = DEFAULT_LANG,
) -> PageContent:
    result = await content.get_page(session, path, lang)
    if result is None:
        raise HTTPException(status_code=404, detail="Page not found")
    return result
