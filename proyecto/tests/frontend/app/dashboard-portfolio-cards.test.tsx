/**
 * Tests F-022 R-008 — Dashboard portfolio cards
 *
 * Spec: proyecto/docs/specs/portfolio-workspace.md — Escenario R-008
 * Target: proyecto/src/frontend/components/dashboard/PortfolioCards.tsx
 *
 * Mocks: @/lib/api, @/lib/auth, next/link.
 */

import React from "react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"

const apiMocks = {
  listPortfolios: vi.fn(),
  getPortfolioAssets: vi.fn(),
  batchAssets: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    listPortfolios: (...a: unknown[]) => apiMocks.listPortfolios(...a),
    getPortfolioAssets: (...a: unknown[]) => apiMocks.getPortfolioAssets(...a),
    batchAssets: (...a: unknown[]) => apiMocks.batchAssets(...a),
  },
}))

const mockUser = { id: "u1", email: "test@test.com" }
let currentUser: typeof mockUser | null = mockUser

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: currentUser, loading: false }),
}))

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))

import PortfolioCards from "@/components/dashboard/PortfolioCards"

const MOCK_PORTFOLIOS = [
  { id: "p1", name: "Mi cartera", description: null, is_default: true, asset_count: 3, currency: "EUR", benchmark: "SPY", created_at: "2026-01-01", updated_at: "2026-01-01" },
  { id: "p2", name: "Crypto", description: null, is_default: false, asset_count: 2, currency: "USD", benchmark: null, created_at: "2026-02-01", updated_at: "2026-02-01" },
]

const MOCK_ASSETS = [
  { id: "a1", symbol: "AAPL", asset_type: "stock", name: "Apple Inc", quantity: 10, avg_buy_price: 150, currency: "USD", notes: null, current_price: 200, gain_pct: 33.3 },
  { id: "a2", symbol: "MSFT", asset_type: "stock", name: "Microsoft", quantity: 5, avg_buy_price: 300, currency: "USD", notes: null, current_price: 400, gain_pct: 33.3 },
]

const MOCK_DETAILS = [
  { ticker: "AAPL", name: "Apple Inc", type: "stock", sector: null, industry: null, market_cap: null, pe_ratio: null, volume: null, week_52_low: null, week_52_high: null, price: 200, currency: "USD", change_pct: 0.02 },
  { ticker: "MSFT", name: "Microsoft", type: "stock", sector: null, industry: null, market_cap: null, pe_ratio: null, volume: null, week_52_low: null, week_52_high: null, price: 400, currency: "USD", change_pct: -0.01 },
]

describe("Dashboard Portfolio Cards — R-008", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    apiMocks.getPortfolioAssets.mockResolvedValue(MOCK_ASSETS)
    apiMocks.batchAssets.mockResolvedValue(MOCK_DETAILS)
  })

  it("R-008.1 usuario autenticado con carteras ve cards", async () => {
    currentUser = mockUser
    apiMocks.listPortfolios.mockResolvedValue(MOCK_PORTFOLIOS)

    render(<PortfolioCards />)
    await waitFor(() => {
      expect(screen.getByText("Mi cartera")).toBeDefined()
      expect(screen.getByText("Crypto")).toBeDefined()
    })
  })

  it("R-008.2 card muestra nombre y nº activos", async () => {
    currentUser = mockUser
    apiMocks.listPortfolios.mockResolvedValue(MOCK_PORTFOLIOS)

    render(<PortfolioCards />)
    await waitFor(() => {
      expect(screen.getByText("Mi cartera")).toBeDefined()
      expect(screen.getByText(/3 activos/i)).toBeDefined()
    })
  })

  it("R-008.3 card es enlace a /portfolio", async () => {
    currentUser = mockUser
    apiMocks.listPortfolios.mockResolvedValue(MOCK_PORTFOLIOS)

    render(<PortfolioCards />)
    await waitFor(() => screen.getByText("Mi cartera"))

    const link = screen.getByText("Mi cartera").closest("a")
    expect(link).toBeDefined()
    expect(link?.getAttribute("href")).toContain("/portfolio")
  })

  it("R-008.4 usuario anónimo no ve sección de carteras", async () => {
    currentUser = null

    render(<PortfolioCards />)

    await waitFor(() => {
      expect(screen.queryByText("Mi cartera")).toBeNull()
    })
  })

  it("R-008.5 card muestra valor total, cambio 24h y risk score", async () => {
    currentUser = mockUser
    apiMocks.listPortfolios.mockResolvedValue([MOCK_PORTFOLIOS[0]])

    render(<PortfolioCards />)
    await waitFor(() => {
      // Valor total = 10*200 + 5*400 = 4000. Formato es-ES (coma decimal);
      // el separador de miles ("." o ausente) depende de los datos ICU del
      // entorno Node, así que se tolera con o sin agrupación.
      expect(screen.getByText(/valor total/i)).toBeDefined()
      expect(screen.getByText(/4\.?000,00/)).toBeDefined()
      expect(screen.getByText(/cambio 24h/i)).toBeDefined()
      expect(screen.getByText(/riesgo/i)).toBeDefined()
    })
  })

  it("R-008.6 card resiliente si falla el cambio 24h", async () => {
    currentUser = mockUser
    apiMocks.listPortfolios.mockResolvedValue([MOCK_PORTFOLIOS[0]])
    apiMocks.batchAssets.mockRejectedValue(new Error("network"))

    render(<PortfolioCards />)
    await waitFor(() => {
      expect(screen.getByText("Mi cartera")).toBeDefined()
      expect(screen.getByText(/4\.?000,00/)).toBeDefined()
    })
  })
})
