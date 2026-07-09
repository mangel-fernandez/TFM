/**
 * Tests F-034 — Botón "Crear alerta" en la ficha de activo (/asset/[ticker])
 *
 * Target: proyecto/src/frontend/app/asset/[ticker]/page.tsx
 */
import React from "react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"

vi.mock("next/navigation", () => ({
  useParams: () => ({ ticker: "AAPL" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/asset/AAPL",
}))

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...(rest as Record<string, unknown>)}>{children}</a>
  ),
}))

const useAuthMock = vi.fn()
vi.mock("@/lib/auth/useAuth", () => ({
  useAuth: (...args: unknown[]) => useAuthMock(...args),
  default: (...args: unknown[]) => useAuthMock(...args),
}))

const apiMocks = {
  assetDetail: vi.fn(),
  assetHistory: vi.fn(),
  createAlert: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    assetDetail: (...args: unknown[]) => apiMocks.assetDetail(...args),
    assetHistory: (...args: unknown[]) => apiMocks.assetHistory(...args),
    createAlert: (...args: unknown[]) => apiMocks.createAlert(...args),
  },
}))

import AssetPage from "@/app/asset/[ticker]/page"

const MOCK_DETAIL = {
  ticker: "AAPL", name: "Apple Inc", type: "stock", sector: "Technology", industry: "Consumer Electronics",
  market_cap: 3_000_000_000_000, pe_ratio: 30, volume: 1_000_000,
  week_52_low: 150, week_52_high: 220, price: 195.5, currency: "USD", change_pct: 1.2, news: [],
}

function authedState() {
  return { user: { id: "u1", email: "ada@example.com" }, isLoading: false }
}

function guestState() {
  return { user: null, isLoading: false }
}

describe("AssetPage — F-034 crear alerta", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMocks.assetDetail.mockResolvedValue(MOCK_DETAIL)
    apiMocks.assetHistory.mockResolvedValue([])
  })

  it("usuario autenticado: click en 'Crear alerta' abre el modal con el ticker de la página", async () => {
    useAuthMock.mockReturnValue(authedState())
    render(<AssetPage />)

    await waitFor(() => screen.getByText("Apple Inc"))
    fireEvent.click(screen.getByRole("button", { name: /crear alerta/i }))

    await waitFor(() => {
      expect(screen.getByText(/Crear alerta — AAPL/)).toBeInTheDocument()
    })
  })

  it("usuario anónimo: click en 'Crear alerta' pide iniciar sesión en vez de abrir el formulario", async () => {
    useAuthMock.mockReturnValue(guestState())
    render(<AssetPage />)

    await waitFor(() => screen.getByText("Apple Inc"))
    fireEvent.click(screen.getByRole("button", { name: /crear alerta/i }))

    await waitFor(() => {
      expect(screen.getByText(/necesitas una cuenta gratuita/i)).toBeInTheDocument()
    })
    expect(screen.queryByText(/Crear alerta — AAPL/)).not.toBeInTheDocument()
  })
})
