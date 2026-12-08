import json
import logging
from contextvars import ContextVar

from app.core.config import Settings

request_id_actual: ContextVar[str | None] = ContextVar("request_id", default=None)

_CAMPOS = ("method", "path", "status", "duration_ms", "request_id")


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        linea = {
            "time": self.formatTime(record),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            **{c: getattr(record, c) for c in _CAMPOS if hasattr(record, c)},
        }
        if record.exc_info:
            linea["exception"] = self.formatException(record.exc_info)
        return json.dumps(linea, ensure_ascii=False)


def configurar_logging(config: Settings) -> None:
    handler = logging.StreamHandler()
    handler.setFormatter(
        JsonFormatter()
        if config.environment == "production"
        else logging.Formatter("%(asctime)s %(levelname)s %(name)s %(message)s")
    )
    logger = logging.getLogger("app")
    logger.handlers = [handler]
    logger.setLevel(config.log_level.upper())
