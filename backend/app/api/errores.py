from collections.abc import Mapping
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app.core.errors import ErrorDominio

_HTTP = {
    404: ("no_encontrado", "Recurso no encontrado"),
    405: ("metodo_no_permitido", "Método no permitido"),
}


def _respuesta(
    status: int,
    code: str,
    message: str,
    headers: Mapping[str, str] | None = None,
    **extra: Any,
) -> JSONResponse:
    cuerpo = {"code": code, "message": message, "request_id": None, **extra}
    return JSONResponse(cuerpo, status_code=status, headers=headers)


async def _dominio(_: Request, exc: ErrorDominio) -> JSONResponse:
    return _respuesta(exc.status, exc.code, exc.message)


async def _http(_: Request, exc: HTTPException) -> JSONResponse:
    code, message = _HTTP.get(exc.status_code, ("error_http", str(exc.detail)))
    return _respuesta(exc.status_code, code, message, exc.headers)


async def _validacion(_: Request, exc: RequestValidationError) -> JSONResponse:
    fields = [{"loc": list(e["loc"]), "msg": e["msg"]} for e in exc.errors()]
    return _respuesta(422, "validacion", "Datos no válidos", fields=fields)


async def _inesperado(_: Request, __: Exception) -> JSONResponse:
    return _respuesta(500, "error_interno", "Error interno del servidor")


def registrar_errores(app: FastAPI) -> None:
    app.exception_handler(ErrorDominio)(_dominio)
    app.exception_handler(HTTPException)(_http)
    app.exception_handler(RequestValidationError)(_validacion)
    app.exception_handler(Exception)(_inesperado)
