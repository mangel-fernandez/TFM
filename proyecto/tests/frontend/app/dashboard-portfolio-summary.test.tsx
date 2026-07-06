/**
 * Tests — Resumen de cartera del dashboard
 *
 * Target: proyecto/src/frontend/app/page.tsx (analyzeDefaultPortfolio)
 * Verifica: análisis fresco de la cartera principal (is_default) con pesos
 * por VALOR (no por cantidad), nombre visible y botón de recálculo.
 */

import React from "react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"

const apiMocks = {
  marketOverview: vi.fn(),
  listPortfolios: vi.fn(),
  getPortfolioAssets: vi.fn(),
  analyzePortfolio: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    marketOverview: (...a: unknown[]) => apiMocks.marketOverview(...a),
    listPortfolios: (...a: unknown[]) => apiMocks.listPortfolios(...a),
    getPortfolioAssets: (...a: unknown[]) => apiMocks.getPortfolioAssets(...a),
    analyzePortfolio: (...a: unknown[]) => apiMocks.analyzePortfolio(...a),
  },
}))

const mockUser = { id: "u1", email: "test@test.com" }

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: mockUser, session: null, isLoading: false }),
}))

// Secciones pesadas del dashboard, fuera del alcance de estos tests
vi.mock("@/components/dashboard/MarketMonitor", () => ({ default: () => <div /> }))
vi.mock("@/components/dashboard/WatchlistSection", () => ({ default: () => <div /> }))
vi.mock("@/components/dashboard/PortfolioCards", () => ({ default: () => <div /> }))

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))

import Home from "@/app/page"

const PORTFOLIOS = [
  { id: "p1", name: "Antigua", description: null, is_default: false, asset_count: 1, currency: "EUR", benchmark: "SPY", created_at: "2026-01-01", updated_at: "2026-01-01" },
  { id: "p2", name: "Global Tech", description: null, is_default: true, asset_count: 2, currency: "EUR", benchmark: "SPY", created_at: "2026-02-01", updated_at: "2026-02-01" },
]

// AAPL: 10 × 200 = 2000 (80%) · BTC: 0.005 × 100000 = 500 (20%)
const ASSETS = [
  { id: "a1", symbol: "AAPL", asset_type: "stock", name: "Apple Inc", quantity: 10, avg_buy_price: 150, currency: "USD", notes: null, current_price: 200, gain_pct: 33.3 },
  { id: "a2", symbol: "BTC-USD", asset_type: "crypto", name: "Bitcoin", quantity: 0.005, avg_buy_price: 90000, currency: "USD", notes: null, current_price: 100000, gain_pct: 11.1 },
]

const ANALYSIS = {
  holdings: [], sharpe_ratio: 1.2, annualized_volatility: 0.2,
  max_drawdown: -0.1, total_return: 0.15, hhi: 0.68,
}

describe("Dashboard — resumen de cartera principal", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    sessionStorage.clear()
    apiMocks.marketOverview.mockResolvedValue({ indices: [] })
    apiMocks.listPortfolios.mockResolvedValue(PORTFOLIOS)
    apiMocks.getPortfolioAssets.mockResolvedValue(ASSETS)
    apiMocks.analyzePortfolio.mockResolvedValue(ANALYSIS)
  })

  it("analiza la cartera is_default (no la primera) con pesos por valor", async () => {
    render(<Home />)

    await waitFor(() => {
      expect(apiMocks.getPortfolioAssets).toHaveBeenCalledWith("p2")
      expect(apiMocks.analyzePortfolio).toHaveBeenCalled()
    })

    const holdings = apiMocks.analyzePortfolio.mock.calls[0][0] as { ticker: string; weight: number }[]
    const aapl = holdings.find((h) => h.ticker === "AAPL")
    const btc = holdings.find((h) => h.ticker === "BTC-USD")
    expect(aapl?.weight).toBeCloseTo(0.8, 5)
    expect(btc?.weight).toBeCloseTo(0.2, 5)
  })

  it("muestra el nombre de la cartera analizada en la cabecera", async () => {
    render(<Home />)

    await waitFor(() => {
      expect(screen.getByText(/Métricas — Global Tech/)).toBeDefined()
    })
  })

  it("recalcula siempre aunque exista análisis cacheado en sessionStorage", async () => {
    sessionStorage.setItem("portfolio_analysis", JSON.stringify({ ...ANALYSIS, hhi: 1.0 }))
    sessionStorage.setItem("portfolio_analysis_name", "Vieja simulación")

    render(<Home />)

    await waitFor(() => {
      expect(apiMocks.analyzePortfolio).toHaveBeenCalled()
      expect(screen.getByText(/Métricas — Global Tech/)).toBeDefined()
    })
  })

  it("el botón de recalcular vuelve a lanzar el análisis", async () => {
    render(<Home />)
    await waitFor(() => expect(apiMocks.analyzePortfolio).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole("button", { name: /recalcular análisis/i }))

    await waitFor(() => {
      expect(apiMocks.analyzePortfolio).toHaveBeenCalledTimes(2)
    })
  })
})
