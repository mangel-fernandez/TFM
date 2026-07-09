/**
 * Tests F-012 R-006 — Interceptor JWT en lib/api.ts
 *
 * Spec: proyecto/docs/specs/auth-frontend.md — Escenario R-006 (sub-escenarios .1 a .5)
 * Target (NO modificado todavía → rojo válido por ausencia de lógica):
 *   - proyecto/src/frontend/lib/api.ts (debe adjuntar Authorization Bearer, omitirlo si Guest,
 *     releer la sesión antes de cada fetch y disparar signOut() en 401).
 *
 * Convención: cada `it()` referencia el ID R-006.X para trazabilidad bidireccional Spec ↔ test.
 * Mocks:
 *   - `@/lib/supabase` → cliente fake con auth.{getSession, signOut} controlables.
 *   - `globalThis.fetch` → vi.spyOn con respuestas configurables por test.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// ─────────────────────────────────────────────────────────────────────────────
// Mock de @/lib/supabase. Las fn() viven en `mocks` para reconfigurarlas por test.
// ─────────────────────────────────────────────────────────────────────────────
const mocks = {
  getSession: vi.fn(),
  signOut: vi.fn(),
}

vi.mock("@/lib/supabase", () => {
  return {
    supabase: {
      auth: {
        getSession: (...args: unknown[]) => mocks.getSession(...args),
        signOut: (...args: unknown[]) => mocks.signOut(...args),
      },
    },
  }
})

// fetch spy global; cada test lo (re)configura.
let fetchSpy: ReturnType<typeof vi.spyOn>

function makeResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

async function loadApi() {
  const mod = await import("@/lib/api")
  return mod
}

function extractAuthHeader(call: unknown[]): string | undefined {
  // fetch(url, init) — init.headers puede ser objeto plano o Headers.
  const init = call[1] as RequestInit | undefined
  if (!init || !init.headers) return undefined
  const h = init.headers
  if (h instanceof Headers) {
    return h.get("Authorization") ?? undefined
  }
  if (Array.isArray(h)) {
    const entry = h.find(([k]) => String(k).toLowerCase() === "authorization")
    return entry ? String(entry[1]) : undefined
  }
  const record = h as Record<string, string>
  // Buscar la clave de forma case-insensitive.
  const key = Object.keys(record).find((k) => k.toLowerCase() === "authorization")
  return key ? record[key] : undefined
}

describe("R-006 — Interceptor JWT en lib/api.ts", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    // Default: sin sesión.
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null })
    mocks.signOut.mockResolvedValue({ error: null })
    fetchSpy = vi.spyOn(globalThis, "fetch")
  })

  afterEach(() => {
    fetchSpy.mockRestore()
    vi.clearAllMocks()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-006.1 — Request autenticado con token vigente
  // ───────────────────────────────────────────────────────────────────────
  it("R-006.1 fetchApi adjunta Authorization: Bearer TOKEN_X cuando getSession devuelve sesión válida", async () => {
    mocks.getSession.mockResolvedValue({
      data: { session: { access_token: "TOKEN_X", token_type: "bearer" } },
      error: null,
    })
    fetchSpy.mockImplementation(async () => makeResponse(200, { status: "ok" }))

    const { api } = await loadApi()
    await api.health()

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const headerValue = extractAuthHeader(fetchSpy.mock.calls[0])
    expect(headerValue).toBe("Bearer TOKEN_X")
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-006.2 — Request de Guest no lleva header
  // ───────────────────────────────────────────────────────────────────────
  it("R-006.2 fetchApi NO adjunta Authorization cuando getSession devuelve session: null (Guest)", async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null })
    fetchSpy.mockImplementation(async () => makeResponse(200, { status: "ok" }))

    const { api } = await loadApi()
    await api.health()

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const headerValue = extractAuthHeader(fetchSpy.mock.calls[0])
    expect(headerValue).toBeUndefined()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-006.3 — Refresh transparente antes de expirar
  // ───────────────────────────────────────────────────────────────────────
  it("R-006.3 dos llamadas consecutivas releen getSession() y envían el token vigente (no cacheado)", async () => {
    // El SDK puede refrescar entre llamadas; getSession devuelve un token distinto cada vez.
    const tokens = ["TOKEN_OLD", "TOKEN_NEW"]
    mocks.getSession.mockImplementation(async () => ({
      data: { session: { access_token: tokens.shift() ?? "TOKEN_FALLBACK", token_type: "bearer" } },
      error: null,
    }))
    fetchSpy.mockImplementation(async () => makeResponse(200, { status: "ok" }))

    const { api } = await loadApi()
    await api.health()
    await api.health()

    expect(fetchSpy).toHaveBeenCalledTimes(2)
    // El interceptor debe leer la sesión ANTES de cada fetch (al menos una vez por request).
    expect(mocks.getSession.mock.calls.length).toBeGreaterThanOrEqual(2)

    expect(extractAuthHeader(fetchSpy.mock.calls[0])).toBe("Bearer TOKEN_OLD")
    expect(extractAuthHeader(fetchSpy.mock.calls[1])).toBe("Bearer TOKEN_NEW")
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-006.4 — 401 desde el backend propaga el error SIN cerrar sesión
  // Comportamiento actualizado (hotfix 2026-07-03): el signOut() automático
  // en 401 causaba un TypeError en producción y cerraba la sesión ante 401
  // transitorios del backend. Ahora el interceptor solo propaga el error;
  // la decisión de re-loguear queda en la UI. Ver decisions-log.md 2026-07-03.
  // ───────────────────────────────────────────────────────────────────────
  it("R-006.4 ante 401 del backend, el interceptor propaga el error sin ejecutar signOut()", async () => {
    mocks.getSession.mockResolvedValue({
      data: { session: { access_token: "TOKEN_REVOKED", token_type: "bearer" } },
      error: null,
    })
    fetchSpy.mockImplementation(async () => makeResponse(401, { detail: "Not authenticated" }))

    const { api } = await loadApi()

    await expect(api.health()).rejects.toBeDefined()
    expect(mocks.signOut).not.toHaveBeenCalled()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-006.5 — Retry de red sigue funcionando y relee el token en cada intento
  // ───────────────────────────────────────────────────────────────────────
  it("R-006.5 el retry de red sigue activo: tras TypeError reintenta y el segundo intento también lleva Authorization", async () => {
    mocks.getSession.mockResolvedValue({
      data: { session: { access_token: "TOKEN_X", token_type: "bearer" } },
      error: null,
    })

    let call = 0
    fetchSpy.mockImplementation(async () => {
      call += 1
      if (call === 1) {
        // Simula caída de red — fetch lanza TypeError, condición que dispara el retry actual.
        throw new TypeError("Failed to fetch")
      }
      return makeResponse(200, { status: "ok" })
    })

    const { api } = await loadApi()

    // No debe lanzar — el retry recupera el éxito.
    await expect(api.health()).resolves.toBeDefined()

    expect(fetchSpy).toHaveBeenCalledTimes(2)
    expect(extractAuthHeader(fetchSpy.mock.calls[0])).toBe("Bearer TOKEN_X")
    expect(extractAuthHeader(fetchSpy.mock.calls[1])).toBe("Bearer TOKEN_X")
    // El interceptor relee la sesión al menos una vez por intento (no se cachea el header).
    expect(mocks.getSession.mock.calls.length).toBeGreaterThanOrEqual(2)
  }, 15000)

  // ───────────────────────────────────────────────────────────────────────
  // 204 No Content — DELETE /alerts/{id} (y cualquier otro 204 vía fetchApi)
  // no tiene cuerpo; res.json() lanzaba "Unexpected end of JSON input"
  // incluso con la petición en éxito (bug real reportado por el humano).
  // ───────────────────────────────────────────────────────────────────────
  it("fetchApi resuelve sin lanzar ante una respuesta 204 sin cuerpo (deleteAlert)", async () => {
    mocks.getSession.mockResolvedValue({
      data: { session: { access_token: "TOKEN_X", token_type: "bearer" } },
      error: null,
    })
    fetchSpy.mockImplementation(async () => new Response(null, { status: 204 }))

    const { api } = await loadApi()

    await expect(api.deleteAlert("a1")).resolves.toBeUndefined()
  })
})
