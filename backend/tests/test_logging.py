import json
import logging

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import Settings
from app.core.logging import JsonFormatter
from app.main import create_app


def _explota() -> None:
    raise RuntimeError("secreto")


async def test_log_json_por_peticion(client: AsyncClient, caplog: pytest.LogCaptureFixture) -> None:
    with caplog.at_level(logging.INFO, logger="app"):
        await client.get("/health", headers={"X-Request-ID": "prueba-123"})
    [registro] = [r for r in caplog.records if r.name == "app.acceso"]
    linea = json.loads(JsonFormatter().format(registro))
    assert linea["method"] == "GET"
    assert linea["path"] == "/health"
    assert linea["status"] == 200
    assert linea["duration_ms"] >= 0
    assert linea["request_id"] == "prueba-123"


async def test_500_se_loguea_error_con_traza(caplog: pytest.LogCaptureFixture) -> None:
    app = create_app(Settings())
    app.get("/prueba/explota")(_explota)
    transport = ASGITransport(app=app, raise_app_exceptions=False)
    async with AsyncClient(transport=transport, base_url="http://t") as c:
        r = await c.get("/prueba/explota")
    assert r.json()["request_id"] == r.headers["x-request-id"]
    [error] = [e for e in caplog.records if e.name.startswith("app") and e.levelname == "ERROR"]
    assert error.exc_info is not None
