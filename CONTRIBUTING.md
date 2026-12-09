# Cómo contribuir

## Ramas

Cada cambio sale de `master` en una rama `<tipo>/<descripcion>`, con la descripción corta, en minúsculas y separada por guiones:

```
feat/cliente-api
fix/error-oraciones
docs/guia-contribucion
```

## Commits

Seguimos [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/): `<tipo>: <descripción en español>`.

| Tipo | Para qué |
|---|---|
| `feat` | Funcionalidad nueva |
| `fix` | Corrección de un error |
| `refactor` | Cambio interno sin cambiar el comportamiento |
| `perf` | Mejora de rendimiento |
| `test` | Solo tests |
| `docs` | Solo documentación |
| `build` | Dependencias, empaquetado, Docker |
| `ci` | Pipeline de CI |
| `chore` | Mantenimiento que no encaja en lo anterior |

Ejemplos del historial:

```
feat: formato de error común
refactor: fetchOraciones usa apiGet
chore: actualizar filelock por CVEs
```

## Antes de subir

`make check` debe terminar en `OK` (el hook `pre-commit` lo ejecuta). Ver los comandos en el [README](README.md#comandos).
