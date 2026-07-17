/**
 * Tests F-021 — Monitor de mercado con pestañas + sparkline cards
 *
 * Spec: proyecto/docs/specs/market-monitor-watchlist.md
 * Plan: proyecto/progress/plan_market-monitor-watchlist.md (GATE 1.5)
 * Target: proyecto/src/frontend/components/dashboard/MarketMonitor.tsx
 *
 * Convención: cada `it()` incluye el ID R-00X.Y para trazabilidad Spec ↔ test.
 * Mocks: @/lib/api, next/link.
 */

import React from "react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"

const apiMocks = {
  marketOverview: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    marketOverview: (...args: unknown[]) => apiMocks.marketOverview(...args),
  },
}))

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))

import MarketMonitor from "@/components/dashboard/MarketMonitor"

const MOCK_INDICES = [
  { ticker: "SPY", label: "S&P 500", price: 543.21, change_pct: 0.0127, currency: "USD", closes: [530, 532, 535, 537, 540, 543] },
  { ticker: "QQQ", label: "NASDAQ", price: 465.89, change_pct: 0.0085, currency: "USD", closes: [460, 462, 464, 465] },
  { ticker: "DIA", label: "Dow Jones", price: 398.50, change_pct: 0.0042, currency: "USD", closes: [396, 397, 398] },
  { ticker: "EWJ", label: "Nikkei", price: 72.30, change_pct: 0.0195, currency: "USD", closes: [70, 71, 72] },
  { ticker: "FXI", label: "China", price: 28.45, change_pct: -0.0123, currency: "USD", closes: [29, 28.8, 28.5] },
  { ticker: "EWG", label: "DAX", price: 33.12, change_pct: 0.0067, currency: "USD", closes: [32.5, 33, 33.1] },
  { ticker: "EWU", label: "FTSE", price: 35.80, change_pct: -0.0034, currency: "USD", closes: [36, 35.9, 35.8] },
  { ticker: "EWP", label: "IBEX", price: 30.25, change_pct: -0.0089, currency: "USD", closes: [31, 30.5, 30.3] },
  { ticker: "EEM", label: "Emergentes", price: 43.67, change_pct: 0.0156, currency: "USD", closes: [42, 43, 43.5] },
]

describe("MarketMonitor — R-002 + R-003", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMocks.marketOverview.mockResolvedValue({ indices: MOCK_INDICES, crypto: [] })
  })

  it("R-002.1 renderiza 4 pestañas con labels correctos", async () => {
    render(<MarketMonitor />)
    await waitFor(() => {
      expect(screen.getByText("Índices populares")).toBeDefined()
      expect(screen.getByText("Mejores del día")).toBeDefined()
      expect(screen.getByText("Peores del día")).toBeDefined()
      expect(screen.getByText("Cripto")).toBeDefined()
    })
  })

  it("R-002.2 pestaña activa por defecto es Índices populares", async () => {
    render(<MarketMonitor />)
    await waitFor(() => {
      expect(screen.getAllByText("S&P 500").length).toBeGreaterThan(0)
      expect(screen.getAllByText("NASDAQ").length).toBeGreaterThan(0)
      expect(screen.getAllByText("Dow Jones").length).toBeGreaterThan(0)
    })
  })

  it("R-002.3 Mejores del día muestra los 3 con mayor change_pct", async () => {
    render(<MarketMonitor />)
    await waitFor(() => screen.getByText("Mejores del día"))
    fireEvent.click(screen.getByText("Mejores del día"))
    // Top 3 by change_pct: EWJ (1.95%), EEM (1.56%), SPY (1.27%)
    await waitFor(() => {
      expect(screen.getAllByText("Nikkei").length).toBeGreaterThan(0)
      expect(screen.getAllByText("Emergentes").length).toBeGreaterThan(0)
      expect(screen.getAllByText("S&P 500").length).toBeGreaterThan(0)
    })
  })

  it("R-002.4 Peores del día muestra los 3 con menor change_pct", async () => {
    render(<MarketMonitor />)
    await waitFor(() => screen.getByText("Peores del día"))
    fireEvent.click(screen.getByText("Peores del día"))
    // Bottom 3 by change_pct: FXI (-1.23%), EWP (-0.89%), EWU (-0.34%)
    await waitFor(() => {
      expect(screen.getAllByText("China").length).toBeGreaterThan(0)
      expect(screen.getAllByText("IBEX").length).toBeGreaterThan(0)
      expect(screen.getAllByText("FTSE").length).toBeGreaterThan(0)
    })
  })

  it("R-003.1 card muestra label, ticker, precio y variación", async () => {
    render(<MarketMonitor />)
    await waitFor(() => {
      expect(screen.getAllByText("S&P 500").length).toBeGreaterThan(0)
      expect(screen.getAllByText(/SPY/).length).toBeGreaterThan(0)
      expect(screen.getAllByText(/543/).length).toBeGreaterThan(0)
      expect(screen.getAllByText(/1[.,]27/).length).toBeGreaterThan(0)
    })
  })

  it("R-003.2 variación positiva → metric-up; negativa → metric-down", async () => {
    render(<MarketMonitor />)
    await waitFor(() => screen.getByText("Peores del día"))
    // SPY is positive in Popular tab — find in card area (not ticker tape)
    const spyPcts = screen.getAllByText(/1[.,]27/)
    const cardPct = spyPcts.find((el) => el.closest("[class*='metric-up'], [class*='positive']"))
    expect(cardPct).toBeDefined()

    // Switch to Under tab to check negative
    fireEvent.click(screen.getByText("Peores del día"))
    await waitFor(() => {
      const chinaCards = screen.getAllByText(/1[.,]23/)
      const neg = chinaCards.find((el) => el.closest("[class*='metric-down'], [class*='accent-terra']"))
      expect(neg).toBeDefined()
    })
  })

  it("R-003.3 sparkline se renderiza con closes válidos", async () => {
    render(<MarketMonitor />)
    await waitFor(() => screen.getAllByText("S&P 500"))
    const sparklines = document.querySelectorAll("svg")
    expect(sparklines.length).toBeGreaterThan(0)
  })

  it("R-003.4 card es un link a /asset/{ticker}", async () => {
    render(<MarketMonitor />)
    await waitFor(() => screen.getAllByText("S&P 500"))
    const labels = screen.getAllByText("S&P 500")
    const cardLabel = labels.find((el) => el.closest("a"))
    expect(cardLabel).toBeDefined()
    expect(cardLabel?.closest("a")?.getAttribute("href")).toBe("/asset/SPY")
  })
})
