import logging
import re
import time
from urllib.parse import quote
from uuid import uuid4

from starlette.datastructures import Headers, MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.api.errores import respuesta_interna
from app.core.logging import request_id_actual

_VALIDO = re.compile(r"[A-Za-z0-9-]{1,64}")
_acceso = logging.getLogger("app.acceso")
_errores = logging.getLogger("app.errores")


class PeticionMiddleware:
    """Asigna el request id, convierte lo no controlado en 500 y registra cada petición."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        recibido = Headers(scope=scope).get("x-request-id", "")
        request_id = recibido if _VALIDO.fullmatch(recibido) else str(uuid4())
        token = request_id_actual.set(request_id)
        inicio = time.perf_counter()
        status: int | None = None

        async def enviar(message: Message) -> None:
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
                MutableHeaders(scope=message)["X-Request-ID"] = request_id
            await send(message)

        try:
            await self.app(scope, receive, enviar)
        except Exception:
            _errores.exception("Error no controlado request_id=%s", request_id)
            if status is not None:
                raise
            await respuesta_interna()(scope, receive, enviar)
        finally:
            _registrar(scope, status or 500, inicio, request_id)
            request_id_actual.reset(token)


def _registrar(scope: Scope, status: int, inicio: float, request_id: str) -> None:
    datos = {
        "method": scope["method"],
        "path": quote(scope["path"]),
        "status": status,
        "duration_ms": round((time.perf_counter() - inicio) * 1000, 2),
        "request_id": request_id,
    }
    _acceso.info(
        "%(method)s %(path)s %(status)s %(duration_ms)sms request_id=%(request_id)s",
        datos,
        extra=datos,
    )
