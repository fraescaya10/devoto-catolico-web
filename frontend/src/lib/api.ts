import type { z } from "zod";

import { errorApiSchema } from "@/domain/api";

const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000";
const TIMEOUT_MS = 5000;

export class ApiError extends Error {
  override readonly name = "ApiError";

  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly requestId?: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}

async function errorDeRespuesta(res: Response): Promise<ApiError> {
  const cabecera = res.headers.get("X-Request-ID") ?? undefined;
  const cuerpo = errorApiSchema.safeParse(await res.json().catch(() => null));
  if (!cuerpo.success) {
    return new ApiError(res.status, `http_${res.status}`, `API respondió ${res.status}`, cabecera);
  }
  const { code, message, request_id } = cuerpo.data;
  return new ApiError(res.status, code, message, request_id ?? cabecera);
}

function errorDeRed(cause: unknown): ApiError {
  return new ApiError(0, "red", "No se pudo conectar con la API", undefined, { cause });
}

function respuestaInvalida(res: Response, cause: unknown): ApiError {
  const requestId = res.headers.get("X-Request-ID") ?? undefined;
  const mensaje = "Respuesta inesperada de la API";
  return new ApiError(res.status, "respuesta_invalida", mensaje, requestId, { cause });
}

export async function apiGet<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const signal = init?.signal ?? AbortSignal.timeout(TIMEOUT_MS);
  const res = await fetch(`${API_URL}${path}`, { ...init, signal }).catch((cause: unknown) => {
    throw errorDeRed(cause);
  });
  if (!res.ok) throw await errorDeRespuesta(res);

  const json: unknown = await res.json().catch((cause: unknown) => {
    throw cause instanceof SyntaxError ? respuestaInvalida(res, cause) : errorDeRed(cause);
  });
  const cuerpo = schema.safeParse(json);
  if (cuerpo.success) return cuerpo.data;
  throw respuestaInvalida(res, cuerpo.error);
}
