import type { z } from "zod";

import { errorApiSchema } from "@/domain/api";

const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000";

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

export async function apiGet<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, init).catch((cause: unknown) => {
    throw new ApiError(0, "red", "No se pudo conectar con la API", undefined, { cause });
  });
  if (!res.ok) throw await errorDeRespuesta(res);

  const cuerpo = schema.safeParse(await res.json().catch(() => undefined));
  if (cuerpo.success) return cuerpo.data;
  const requestId = res.headers.get("X-Request-ID") ?? undefined;
  throw new ApiError(
    res.status,
    "respuesta_invalida",
    "Respuesta inesperada de la API",
    requestId,
    {
      cause: cuerpo.error,
    },
  );
}
