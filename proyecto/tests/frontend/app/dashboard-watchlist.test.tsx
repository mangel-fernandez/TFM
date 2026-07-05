/**
 * Tests F-021 — R-006 Sección "Mis favoritos" en dashboard
 *
 * Spec: proyecto/docs/specs/market-monitor-watchlist.md
 * Plan: proyecto/progress/plan_market-monitor-watchlist.md (GATE 1.5)
 * Target: proyecto/src/frontend/components/dashboard/WatchlistSection.tsx
 *
 * Convención: cada `it()` incluye el ID R-006.Y para trazabilidad Spec ↔ test.
 */

import React from "react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"

const apiMocks = {
  getWatchlist: vi.fn(),
  addToWatchlist: vi.fn(),
  removeFromWatchlist: vi.fn(),
  searchAssets: vi.fn(),
  assetDetail: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    getWatchlist: (...args: unknown[]) => apiMocks.getWatchlist(...args),
    addToWatchlist: (...args: unknown[]) => apiMocks.addToWatchlist(...args),
    removeFromWatchlist: (...args: unknown[]) => apiMocks.removeFromWatchlist(...args),
    searchAssets: (...args: unknown[]) => apiMocks.searchAssets(...args),
    assetDetail: (...args: unknown[]) => apiMocks.assetDetail(...args),
  },
}))

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))

import WatchlistSection from "@/components/dashboard/WatchlistSection"

const MOCK_WATCHLIST_ITEMS = [
  { ticker: "AAPL", added_at: "2026-07-05T00:00:00Z" },
  { ticker: "MSFT", added_at: "2026-07-05T01:00:00Z" },
]

const MOCK_ASSET_DETAIL_AAPL = {
  ticker: "AAPL",
  name: "Apple Inc",
  type: "stock",
  price: 195.50,
  change_pct: 0.0125,
  currency: "USD",
}

const MOCK_ASSET_DETAIL_MSFT = {
  ticker: "MSFT",
  name: "Microsoft Corp",
  type: "stock",
  price: 425.30,
  change_pct: -0.0032,
  currency: "USD",
}

describe("WatchlistSection — R-006", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("R-006.1 usuario autenticado con favoritos ve la sección", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: MOCK_WATCHLIST_ITEMS })
    apiMocks.assetDetail.mockImplementation((ticker: string) => {
      if (ticker === "AAPL") return Promise.resolve(MOCK_ASSET_DETAIL_AAPL)
      if (ticker === "MSFT") return Promise.resolve(MOCK_ASSET_DETAIL_MSFT)
      return Promise.resolve(null)
    })

    render(<WatchlistSection isAuthenticated={true} />)

    await waitFor(() => {
      expect(screen.getByText("Mis favoritos")).toBeDefined()
      expect(screen.getByText(/AAPL/)).toBeDefined()
      expect(screen.getByText(/MSFT/)).toBeDefined()
    })
  })

  it("R-006.2 estado vacío muestra CTA 'Añade tus activos favoritos'", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: [] })

    render(<WatchlistSection isAuthenticated={true} />)

    await waitFor(() => {
      expect(screen.getByText("Mis favoritos")).toBeDefined()
      expect(screen.getByText(/Añade tus activos favoritos/)).toBeDefined()
    })
  })

  it("R-006.3 botón × llama DELETE y quita la card", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: MOCK_WATCHLIST_ITEMS })
    apiMocks.assetDetail.mockImplementation((ticker: string) => {
      if (ticker === "AAPL") return Promise.resolve(MOCK_ASSET_DETAIL_AAPL)
      if (ticker === "MSFT") return Promise.resolve(MOCK_ASSET_DETAIL_MSFT)
      return Promise.resolve(null)
    })
    apiMocks.removeFromWatchlist.mockResolvedValue(undefined)

    render(<WatchlistSection isAuthenticated={true} />)

    await waitFor(() => screen.getByText(/AAPL/))

    const removeButtons = screen.getAllByLabelText(/quitar/i)
    fireEvent.click(removeButtons[0])

    await waitFor(() => {
      expect(apiMocks.removeFromWatchlist).toHaveBeenCalledWith("AAPL")
    })
  })

  it("R-006.4 botón + abre buscador y POST añade el activo", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: [] })
    apiMocks.searchAssets.mockResolvedValue({
      query: "GOOG",
      results: [{ ticker: "GOOG", name: "Alphabet Inc", type: "stock", price: 180, currency: "USD", change_pct: 0.01 }],
    })
    apiMocks.addToWatchlist.mockResolvedValue({ ticker: "GOOG", added_at: "2026-07-05T02:00:00Z" })
    apiMocks.assetDetail.mockResolvedValue({
      ticker: "GOOG", name: "Alphabet Inc", type: "stock", price: 180, change_pct: 0.01, currency: "USD",
    })

    render(<WatchlistSection isAuthenticated={true} />)

    await waitFor(() => screen.getByText(/Añade tus activos favoritos/))

    // Click the add button
    const addBtn = screen.getByLabelText(/añadir/i)
    fireEvent.click(addBtn)

    // Search input should appear
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/buscar/i)).toBeDefined()
    })

    // Type and search
    const input = screen.getByPlaceholderText(/buscar/i)
    fireEvent.change(input, { target: { value: "GOOG" } })

    await waitFor(() => {
      expect(apiMocks.searchAssets).toHaveBeenCalledWith("GOOG")
    })

    // Click on the search result to add
    await waitFor(() => screen.getByText(/Alphabet/))
    fireEvent.click(screen.getByText(/Alphabet/))

    await waitFor(() => {
      expect(apiMocks.addToWatchlist).toHaveBeenCalledWith("GOOG")
    })
  })

  it("R-006.5 usuario no autenticado no ve la sección", () => {
    render(<WatchlistSection isAuthenticated={false} />)
    expect(screen.queryByText("Mis favoritos")).toBeNull()
  })
})
