import pytest
from httpx import ASGITransport, AsyncClient
from pydantic import ValidationError

from app.core.config import Settings
from app.main import create_app


def _cliente(entorno: str, monkeypatch: pytest.MonkeyPatch) -> AsyncClient:
    monkeypatch.setenv("APP_ENV", entorno)
    app = create_app(Settings())
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://t")


def test_entorno_por_defecto_development(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("APP_ENV", raising=False)
    assert Settings().environment == "development"


def test_entorno_invalido_falla(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_ENV", "staging")
    with pytest.raises(ValidationError):
        Settings()


async def test_production_sin_docs(monkeypatch: pytest.MonkeyPatch) -> None:
    async with _cliente("production", monkeypatch) as c:
        assert (await c.get("/docs")).status_code == 404
        assert (await c.get("/openapi.json")).status_code == 404


async def test_development_con_docs(monkeypatch: pytest.MonkeyPatch) -> None:
    async with _cliente("development", monkeypatch) as c:
        assert (await c.get("/openapi.json")).status_code == 200
