from httpx import AsyncClient


async def test_listar(client: AsyncClient) -> None:
    r = await client.get("/api/v1/public/oraciones")
    assert r.status_code == 200
    assert [o["slug"] for o in r.json()] == ["padre-nuestro"]


async def test_obtener_inexistente_404(client: AsyncClient) -> None:
    r = await client.get("/api/v1/public/oraciones/nada")
    assert r.status_code == 404


async def test_health(client: AsyncClient) -> None:
    assert (await client.get("/health")).json() == {"status": "ok"}
