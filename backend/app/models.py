"""SQLAlchemy ORM models：選單樹與各語系頁面內容。"""

from datetime import datetime
from typing import Any

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, MetaData, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

LANGS = ("tw", "en", "cn")
LANG_CHECK = "lang IN ('tw', 'en', 'cn')"

# 固定 constraint 命名，讓 Alembic autogenerate 與 downgrade 穩定
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING_CONVENTION)


class MenuItem(Base):
    """主選單節點；有子節點者為分類（如 `/about`）。"""

    __tablename__ = "menu_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    parent_id: Mapped[int | None] = mapped_column(
        ForeignKey("menu_items.id", ondelete="CASCADE"), index=True
    )
    path: Mapped[str] = mapped_column(String(255), unique=True)
    sort_order: Mapped[int] = mapped_column(default=0)

    translations: Mapped[list[MenuItemTranslation]] = relationship(
        back_populates="menu_item", cascade="all, delete-orphan"
    )


class MenuItemTranslation(Base):
    __tablename__ = "menu_item_translations"
    __table_args__ = (CheckConstraint(LANG_CHECK, name="lang"),)

    menu_item_id: Mapped[int] = mapped_column(
        ForeignKey("menu_items.id", ondelete="CASCADE"), primary_key=True
    )
    lang: Mapped[str] = mapped_column(String(2), primary_key=True)
    # `\n` 代表原站的 `<br>`
    label: Mapped[str] = mapped_column(String(255))

    menu_item: Mapped[MenuItem] = relationship(back_populates="translations")


class Page(Base):
    """站內頁面，以原站路徑識別（首頁為 `/`）。"""

    __tablename__ = "pages"

    id: Mapped[int] = mapped_column(primary_key=True)
    path: Mapped[str] = mapped_column(String(255), unique=True)

    translations: Mapped[list[PageTranslation]] = relationship(
        back_populates="page", cascade="all, delete-orphan"
    )


class PageTranslation(Base):
    """頁面的單一語系內容；沒有該語系的列代表該語系沒有此頁（回 404）。"""

    __tablename__ = "page_translations"
    __table_args__ = (CheckConstraint(LANG_CHECK, name="lang"),)

    page_id: Mapped[int] = mapped_column(
        ForeignKey("pages.id", ondelete="CASCADE"), primary_key=True
    )
    lang: Mapped[str] = mapped_column(String(2), primary_key=True)
    title: Mapped[str] = mapped_column(Text)
    document_title: Mapped[str] = mapped_column(Text)
    description: Mapped[str] = mapped_column(Text, default="")
    breadcrumb: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, default=list)
    html: Mapped[str] = mapped_column(Text)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    page: Mapped[Page] = relationship(back_populates="translations")
