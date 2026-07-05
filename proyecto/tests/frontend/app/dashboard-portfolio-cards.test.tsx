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
}

vi.mock("@/lib/api", () => ({
  api: {
    listPortfolios: (...a: unknown[]) => apiMocks.listPortfolios(...a),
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

describe("Dashboard Portfolio Cards — R-008", () => {
  beforeEach(() => {
    vi.clearAllMocks()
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
})
