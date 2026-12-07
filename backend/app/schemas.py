"""API 回應的 Pydantic schemas；JSON 欄位用 camelCase，與前端型別一致。"""

from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

Lang = Literal["tw", "en", "cn"]
DEFAULT_LANG: Lang = "tw"


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class BreadcrumbItem(ApiModel):
    label: str
    href: str | None


class PageContent(ApiModel):
    path: str
    lang: Lang
    title: str
    document_title: str
    description: str
    breadcrumb: list[BreadcrumbItem]
    html: str


class MenuNode(ApiModel):
    label: str
    path: str
    children: list[MenuNode] | None = None
    """有值代表分類節點；分類本身在原站選單上不可點。"""


class PageList(ApiModel):
    lang: Lang
    paths: list[str]


class Health(ApiModel):
    status: Literal["ok"]
