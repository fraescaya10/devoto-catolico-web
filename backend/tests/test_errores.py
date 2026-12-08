from collections.abc import AsyncIterator

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import Settings
from app.main import create_app


def _por_numero(numero: int) -> int:
    return numero


def _explota() -> None:
    raise RuntimeError("secreto")


@pytest.fixture
async def pruebas() -> AsyncIterator[AsyncClient]:
    app = create_app(Settings())
    app.get("/prueba/numero/{numero}")(_por_numero)
    app.get("/prueba/explota")(_explota)
    transport = ASGITransport(app=app, raise_app_exceptions=False)
    async with AsyncClient(transport=transport, base_url="http://t") as c:
        yield c


async def test_dominio_no_encontrado_formato_comun(client: AsyncClient) -> None:
    r = await client.get("/api/v1/public/oraciones/nada")
    assert r.status_code == 404
    cuerpo = r.json()
    assert set(cuerpo) == {"code", "message", "request_id"}
    assert cuerpo["code"] == "no_encontrado"
    assert cuerpo["message"] == "Oración no encontrada"


async def test_ruta_inexistente_formato_comun(pruebas: AsyncClient) -> None:
    r = await pruebas.get("/no-existe")
    assert r.status_code == 404
    assert set(r.json()) == {"code", "message", "request_id"}
    assert r.json()["code"] == "no_encontrado"


async def test_metodo_no_permitido_405(pruebas: AsyncClient) -> None:
    r = await pruebas.post("/health")
    assert r.status_code == 405
    assert set(r.json()) == {"code", "message", "request_id"}
    assert r.headers["allow"] == "GET"


async def test_validacion_422_con_fields(pruebas: AsyncClient) -> None:
    r = await pruebas.get("/prueba/numero/abc")
    assert r.status_code == 422
    cuerpo = r.json()
    assert set(cuerpo) == {"code", "message", "request_id", "fields"}
    assert cuerpo["code"] == "validacion"
    assert cuerpo["fields"][0]["loc"] == ["path", "numero"]
    assert cuerpo["fields"][0]["msg"]


async def test_error_inesperado_500_sin_detalles(pruebas: AsyncClient) -> None:
    r = await pruebas.get("/prueba/explota")
    assert r.status_code == 500
    assert set(r.json()) == {"code", "message", "request_id"}
    assert r.json()["code"] == "error_interno"
    assert "secreto" not in r.text
