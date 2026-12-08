from uuid import UUID

import pytest
from httpx import AsyncClient


async def test_request_id_generado(client: AsyncClient) -> None:
    r = await client.get("/health")
    assert UUID(r.headers["x-request-id"]).version == 4


async def test_request_id_propagado(client: AsyncClient) -> None:
    r = await client.get("/health", headers={"X-Request-ID": "prueba-123"})
    assert r.headers["x-request-id"] == "prueba-123"


@pytest.mark.parametrize("valor", ["a\nb", "x" * 65, "con espacio"])
async def test_request_id_invalido_se_reemplaza(client: AsyncClient, valor: str) -> None:
    r = await client.get("/health", headers={"X-Request-ID": valor})
    assert UUID(r.headers["x-request-id"]).version == 4


async def test_request_id_en_cuerpo_de_error(client: AsyncClient) -> None:
    r = await client.get("/api/v1/public/oraciones/nada")
    assert r.json()["request_id"] == r.headers["x-request-id"]
