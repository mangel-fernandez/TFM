/**
 * Tests F-022 R-001 — Funciones CRUD de cartera en api.ts
 *
 * Spec: proyecto/docs/specs/portfolio-workspace.md — Escenario R-001
 * Target: proyecto/src/frontend/lib/api.ts
 *
 * Verifica que las 8 funciones CRUD de cartera existen, llaman a las URLs
 * correctas con los métodos HTTP correctos y envían el body esperado.
 *
 * Mocks: @/lib/supabase (session con token), globalThis.fetch.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = {
  getSession: vi.fn(),
}

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => mocks.getSession(...args),
    },
  },
}))

let fetchSpy: ReturnType<typeof vi.spyOn>

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

function emptyResponse(status: number): Response {
  return new Response(null, { status })
}

describe("Portfolio CRUD API functions — R-001", () => {
  beforeEach(() => {
    vi.resetModules()
    mocks.getSession.mockResolvedValue({
      data: { session: { access_token: "test-jwt-token" } },
    })
    fetchSpy = vi.spyOn(globalThis, "fetch")
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("R-001.1 createPortfolio llama POST /portfolios con body correcto", async () => {
    const mockPortfolio = { id: "p1", name: "Test", currency: "EUR", benchmark: "SPY" }
    fetchSpy.mockResolvedValueOnce(jsonResponse(201, mockPortfolio))

    const { api } = await import("@/lib/api")
    const result = await api.createPortfolio({ name: "Test", currency: "EUR", benchmark: "SPY" })

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, opts] = fetchSpy.mock.calls[0]
    expect(url).toContain("/portfolios")
    expect(opts?.method).toBe("POST")
    expect(JSON.parse(opts?.body as string)).toEqual({ name: "Test", currency: "EUR", benchmark: "SPY" })
    expect(result).toEqual(mockPortfolio)
  })

  it("R-001.2 updatePortfolio llama PUT /portfolios/{id}", async () => {
    const mockPortfolio = { id: "p1", name: "Updated" }
    fetchSpy.mockResolvedValueOnce(jsonResponse(200, mockPortfolio))

    const { api } = await import("@/lib/api")
    const result = await api.updatePortfolio("p1", { name: "Updated" })

    const [url, opts] = fetchSpy.mock.calls[0]
    expect(url).toContain("/portfolios/p1")
    expect(opts?.method).toBe("PUT")
    expect(JSON.parse(opts?.body as string)).toEqual({ name: "Updated" })
    expect(result).toEqual(mockPortfolio)
  })

  it("R-001.3 deletePortfolio llama DELETE /portfolios/{id}", async () => {
    fetchSpy.mockResolvedValueOnce(emptyResponse(204))

    const { api } = await import("@/lib/api")
    await api.deletePortfolio("p1")

    const [url, opts] = fetchSpy.mock.calls[0]
    expect(url).toContain("/portfolios/p1")
    expect(opts?.method).toBe("DELETE")
  })

  it("R-001.4 addAsset llama POST /portfolios/{id}/assets", async () => {
    const mockAsset = { id: "a1", symbol: "AAPL", quantity: 10 }
    fetchSpy.mockResolvedValueOnce(jsonResponse(201, mockAsset))

    const { api } = await import("@/lib/api")
    const data = { symbol: "AAPL", asset_type: "stock", quantity: 10, avg_buy_price: 150 }
    const result = await api.addAsset("p1", data)

    const [url, opts] = fetchSpy.mock.calls[0]
    expect(url).toContain("/portfolios/p1/assets")
    expect(opts?.method).toBe("POST")
    expect(JSON.parse(opts?.body as string)).toEqual(data)
    expect(result).toEqual(mockAsset)
  })

  it("R-001.5 updateAsset llama PUT /portfolios/{id}/assets/{assetId}", async () => {
    const mockAsset = { id: "a1", symbol: "AAPL", quantity: 20 }
    fetchSpy.mockResolvedValueOnce(jsonResponse(200, mockAsset))

    const { api } = await import("@/lib/api")
    const result = await api.updateAsset("p1", "a1", { quantity: 20 })

    const [url, opts] = fetchSpy.mock.calls[0]
    expect(url).toContain("/portfolios/p1/assets/a1")
    expect(opts?.method).toBe("PUT")
    expect(JSON.parse(opts?.body as string)).toEqual({ quantity: 20 })
    expect(result).toEqual(mockAsset)
  })

  it("R-001.6 deleteAsset llama DELETE /portfolios/{id}/assets/{assetId}", async () => {
    fetchSpy.mockResolvedValueOnce(emptyResponse(204))

    const { api } = await import("@/lib/api")
    await api.deleteAsset("p1", "a1")

    const [url, opts] = fetchSpy.mock.calls[0]
    expect(url).toContain("/portfolios/p1/assets/a1")
    expect(opts?.method).toBe("DELETE")
  })

  it("R-001.7 stressTest llama POST /portfolios/{id}/stress-test", async () => {
    const mockResults = [{ scenario: "Crash", shock_pct: -20, portfolio_impact_pct: -15, per_asset: [] }]
    fetchSpy.mockResolvedValueOnce(jsonResponse(200, mockResults))

    const { api } = await import("@/lib/api")
    const scenarios = { scenarios: [{ name: "Crash", shock_pct: -20 }] }
    const result = await api.stressTest("p1", scenarios)

    const [url, opts] = fetchSpy.mock.calls[0]
    expect(url).toContain("/portfolios/p1/stress-test")
    expect(opts?.method).toBe("POST")
    expect(JSON.parse(opts?.body as string)).toEqual(scenarios)
    expect(result).toEqual(mockResults)
  })

  it("R-001.8 rebalance llama POST /portfolios/{id}/rebalance", async () => {
    const mockResponse = { disclaimer: "...", results: [{ symbol: "AAPL", delta_units: 5 }] }
    fetchSpy.mockResolvedValueOnce(jsonResponse(200, mockResponse))

    const { api } = await import("@/lib/api")
    const targets = { targets: [{ symbol: "AAPL", target_weight: 0.5 }] }
    const result = await api.rebalance("p1", targets)

    const [url, opts] = fetchSpy.mock.calls[0]
    expect(url).toContain("/portfolios/p1/rebalance")
    expect(opts?.method).toBe("POST")
    expect(JSON.parse(opts?.body as string)).toEqual(targets)
    expect(result).toEqual(mockResponse)
  })
})
