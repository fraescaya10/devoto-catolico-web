import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { apiGet, ApiError } from "@/lib/api";
import { fetchOraciones } from "@/lib/oraciones";

const schema = z.object({ slug: z.string() });

function stubFetch(body: string, init?: ResponseInit) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(body, init));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function fallo(): Promise<ApiError> {
  const error: unknown = await apiGet("/x", schema).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("apiGet", () => {
  it("devuelve el cuerpo validado", async () => {
    const fetchMock = stubFetch(JSON.stringify({ slug: "padre-nuestro" }));
    await expect(apiGet("/x", schema)).resolves.toEqual({ slug: "padre-nuestro" });
    expect(fetchMock).toHaveBeenCalledWith("http://127.0.0.1:8000/x", {
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it("lanza code red si se corta la lectura del cuerpo", async () => {
    const cause = new TypeError("terminated");
    const res = new Response("{}");
    vi.spyOn(res, "json").mockRejectedValue(cause);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(res));
    expect(await fallo()).toMatchObject({ status: 0, code: "red", cause });
  });

  it("lanza ApiError con code, message y requestId del backend", async () => {
    const body = { code: "no_encontrado", message: "No existe", request_id: "abc" };
    stubFetch(JSON.stringify(body), { status: 404 });
    expect(await fallo()).toMatchObject({
      status: 404,
      code: "no_encontrado",
      message: "No existe",
      requestId: "abc",
    });
  });

  it("usa X-Request-ID si el cuerpo no lo trae", async () => {
    const body = { code: "conflicto", message: "Ya existe" };
    stubFetch(JSON.stringify(body), { status: 409, headers: { "X-Request-ID": "cab-1" } });
    expect(await fallo()).toMatchObject({ code: "conflicto", requestId: "cab-1" });
  });

  it("lanza http_<status> con cuerpo no JSON", async () => {
    stubFetch("<html>Bad Gateway</html>", { status: 502 });
    expect(await fallo()).toMatchObject({ status: 502, code: "http_502" });
  });

  it("lanza code red si fetch rechaza", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    expect(await fallo()).toMatchObject({ status: 0, code: "red" });
  });

  it("lanza respuesta_invalida si el schema no cumple", async () => {
    stubFetch(JSON.stringify({ slug: 1 }));
    expect(await fallo()).toMatchObject({ status: 200, code: "respuesta_invalida" });
  });
});

describe("fetchOraciones", () => {
  it("pide la ruta pública con revalidate 60", async () => {
    const fetchMock = stubFetch("[]");
    await expect(fetchOraciones()).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledWith("http://127.0.0.1:8000/api/v1/public/oraciones", {
      next: { revalidate: 60 },
      signal: expect.any(AbortSignal) as AbortSignal,
    });

    stubFetch("", { status: 503 });
    await expect(fetchOraciones()).rejects.toBeInstanceOf(ApiError);
  });
});
