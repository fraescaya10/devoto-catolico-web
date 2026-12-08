class ErrorDominio(Exception):
    status = 400
    code = "error_dominio"

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class NoEncontrado(ErrorDominio):
    status = 404
    code = "no_encontrado"


class Conflicto(ErrorDominio):
    status = 409
    code = "conflicto"
