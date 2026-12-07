"""測試共用設定：使用獨立的 TEST_DATABASE_URL，整個 session 開始時重建 schema 並匯入 seed。"""

import os
from collections.abc import AsyncIterator, Iterator
from pathlib import Path

import httpx
import pytest
from alembic import command
from alembic.config import Config
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class TestSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    test_database_url: str


TEST_DATABASE_URL = TestSettings().test_database_url  # type: ignore[call-arg]
if not TEST_DATABASE_URL.rstrip("/").endswith("_test"):
    raise RuntimeError("TEST_DATABASE_URL 的資料庫名稱必須以 _test 結尾，避免誤清正式資料")
# 在 import app 之前指定，讓 get_settings() 讀到測試資料庫
os.environ["DATABASE_URL"] = TEST_DATABASE_URL


def alembic_config() -> Config:
    cfg = Config(BACKEND_DIR / "alembic.ini")
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    cfg.set_main_option("sqlalchemy.url", TEST_DATABASE_URL)
    cfg.attributes["configure_logger"] = False
    return cfg


@pytest.fixture(scope="session")
def migrated_db() -> Iterator[Config]:
    cfg = alembic_config()
    command.downgrade(cfg, "base")
    command.upgrade(cfg, "head")
    yield cfg


@pytest.fixture(scope="session")
async def seeded_db(migrated_db: Config) -> AsyncIterator[None]:
    from app.db import get_engine, get_sessionmaker
    from app.seed import seed

    async with get_sessionmaker()() as session:
        await seed(session)
    yield
    await get_engine().dispose()


@pytest.fixture(scope="session")
async def client(seeded_db: None) -> AsyncIterator[httpx.AsyncClient]:
    from app.main import app

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
