from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.errores import registrar_errores
from app.api.middleware import PeticionMiddleware
from app.core.config import Settings, settings
from app.core.logging import configurar_logging
from app.db.session import Base, engine
from app.modules.oraciones import models as _models  # noqa: F401  (registra tablas)
from app.modules.oraciones.router import router as oraciones_router


async def health() -> dict[str, str]:
    return {"status": "ok"}


def create_app(config: Settings) -> FastAPI:
    configurar_logging(config)
    produccion = config.environment == "production"

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        # En producción el esquema lo gestiona Alembic.
        if not produccion:
            async with engine.begin() as conn:
                await conn.run_sync(Base.metadata.create_all)
        yield

    app = FastAPI(
        title="Devoto Católico API",
        lifespan=lifespan,
        docs_url=None if produccion else "/docs",
        redoc_url=None if produccion else "/redoc",
        openapi_url=None if produccion else "/openapi.json",
    )
    registrar_errores(app)
    app.add_middleware(PeticionMiddleware)
    app.include_router(oraciones_router, prefix="/api/v1")
    app.get("/health")(health)
    return app


app = create_app(settings)
