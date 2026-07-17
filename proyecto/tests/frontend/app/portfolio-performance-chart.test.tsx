/**
 * Tests — PerformanceChart (evolución cartera vs benchmark)
 *
 * Target: proyecto/src/frontend/components/portfolio/PerformanceChart.tsx
 * Mocks: @/lib/api. Recharts se renderiza dentro de ResponsiveContainer
 * (tamaño 0 en jsdom), así que se verifican los textos, no el SVG.
 */

import React from "react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"

const apiMocks = {
  assetHistory: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    assetHistory: (...a: unknown[]) => apiMocks.assetHistory(...a),
  },
}))

import PerformanceChart from "@/components/portfolio/PerformanceChart"

const ASSETS = [
  { id: "a1", symbol: "AAPL", asset_type: "stock", name: "Apple Inc", quantity: 10, avg_buy_price: 150, currency: "USD", notes: null, current_price: 200, gain_pct: 33.3 },
]

function history(closes: number[]) {
  return closes.map((close, i) => ({
    date: `2026-06-0${i + 1}T00:00:00+00:00`,
    open: close, high: close, low: close, close, volume: 1000,
  }))
}

describe("PerformanceChart — evolución vs benchmark", () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it("muestra retornos de cartera y benchmark normalizados a base 100", async () => {
    // AAPL: 100 → 110 (+10%) · SPY: 400 → 420 (+5%)
    apiMocks.assetHistory.mockImplementation((ticker: string) =>
      Promise.resolve(ticker === "SPY" ? history([400, 410, 420]) : history([100, 105, 110]))
    )

    render(<PerformanceChart assets={ASSETS} benchmark="SPY" />)

    await waitFor(() => {
      expect(screen.getByText(/evolución vs SPY/i)).toBeDefined()
      expect(screen.getByText(/cartera \+10[.,]00%/i)).toBeDefined()
      expect(screen.getByText(/SPY \+5[.,]00%/)).toBeDefined()
    })
  })

  it("pide histórico de cada activo y del benchmark", async () => {
    apiMocks.assetHistory.mockResolvedValue(history([100, 101, 102]))

    render(<PerformanceChart assets={ASSETS} benchmark="QQQ" />)

    await waitFor(() => {
      expect(apiMocks.assetHistory).toHaveBeenCalledWith("AAPL", "6mo")
      expect(apiMocks.assetHistory).toHaveBeenCalledWith("QQQ", "6mo")
    })
  })

  it("usa SPY por defecto si la cartera no tiene benchmark", async () => {
    apiMocks.assetHistory.mockResolvedValue(history([100, 101]))

    render(<PerformanceChart assets={ASSETS} benchmark={null} />)

    await waitFor(() => {
      expect(apiMocks.assetHistory).toHaveBeenCalledWith("SPY", "6mo")
    })
  })

  it("muestra mensaje si no hay histórico suficiente", async () => {
    apiMocks.assetHistory.mockResolvedValue([])

    render(<PerformanceChart assets={ASSETS} benchmark="SPY" />)

    await waitFor(() => {
      expect(screen.getByText(/no hay suficiente histórico/i)).toBeDefined()
    })
  })

  it("no renderiza nada sin activos", () => {
    const { container } = render(<PerformanceChart assets={[]} benchmark="SPY" />)
    expect(container.innerHTML).toBe("")
  })
})
