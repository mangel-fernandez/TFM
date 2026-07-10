/**
 * Tests F-017 — R-002..R-008 Panel de notificaciones
 *
 * Spec: proyecto/docs/specs/notifications-panel.md
 * Target: proyecto/src/frontend/components/topbar/NotificationsPanel.tsx
 */

import React from "react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"

const apiMocks = {
  getWatchlist: vi.fn(),
  assetDetail: vi.fn(),
  recentNews: vi.fn(),
  listAlerts: vi.fn(),
  createAlert: vi.fn(),
  deleteAlert: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    getWatchlist: (...args: unknown[]) => apiMocks.getWatchlist(...args),
    assetDetail: (...args: unknown[]) => apiMocks.assetDetail(...args),
    recentNews: (...args: unknown[]) => apiMocks.recentNews(...args),
    listAlerts: (...args: unknown[]) => apiMocks.listAlerts(...args),
    createAlert: (...args: unknown[]) => apiMocks.createAlert(...args),
    deleteAlert: (...args: unknown[]) => apiMocks.deleteAlert(...args),
  },
}))

import NotificationsPanel from "@/components/topbar/NotificationsPanel"

const MOCK_ALERTS_TRIGGERED = [
  { id: "a1", symbol: "AAPL", alert_type: "price_above", threshold: 200, is_active: true, triggered_at: "2026-07-05T10:00:00Z", created_at: "2026-07-04T00:00:00Z" },
  { id: "a2", symbol: "MSFT", alert_type: "price_below", threshold: 400, is_active: true, triggered_at: "2026-07-05T09:00:00Z", created_at: "2026-07-04T00:00:00Z" },
]

const MOCK_WATCHLIST = [
  { ticker: "AAPL", added_at: "2026-07-05T00:00:00Z" },
  { ticker: "TSLA", added_at: "2026-07-05T00:00:00Z" },
]

const MOCK_NEWS = [
  { url: "https://example.com/1", ticker: "AAPL", title: "Apple announces new product", publisher: "Reuters", published_at: "2026-07-05T08:00:00Z", score: null },
  { url: "https://example.com/2", ticker: "TSLA", title: "Tesla earnings report", publisher: "Bloomberg", published_at: "2026-07-05T07:00:00Z", score: null },
  { url: "https://example.com/3", ticker: "GOOG", title: "Google unrelated news", publisher: "CNBC", published_at: "2026-07-05T06:00:00Z", score: null },
]

const MOCK_ASSET_AAPL = {
  ticker: "AAPL", name: "Apple Inc", type: "stock", price: 205, change_pct: 0.035, currency: "USD",
}

const MOCK_ASSET_TSLA = {
  ticker: "TSLA", name: "Tesla Inc", type: "stock", price: 280, change_pct: -0.001, currency: "USD",
}

describe("NotificationsPanel — R-002..R-008", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    apiMocks.listAlerts.mockResolvedValue([])
  })

  // ── R-002: Badge ─────────────────────────────────────

  it("R-002.1 badge muestra conteo de no leídas", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: MOCK_WATCHLIST })
    apiMocks.assetDetail.mockImplementation((t: string) => {
      if (t === "AAPL") return Promise.resolve(MOCK_ASSET_AAPL)
      if (t === "TSLA") return Promise.resolve(MOCK_ASSET_TSLA)
      return Promise.resolve(null)
    })
    apiMocks.recentNews.mockResolvedValue({ results: MOCK_NEWS })

    render(
      <NotificationsPanel
        isAuthenticated={true}
        alerts={MOCK_ALERTS_TRIGGERED}
      />,
    )

    await waitFor(() => {
      const badge = screen.getByTestId("notification-badge")
      expect(badge).toBeDefined()
      expect(Number(badge.textContent)).toBeGreaterThan(0)
    })
  })

  it("R-002.2 badge no aparece si todo está leído", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: [] })
    apiMocks.recentNews.mockResolvedValue({ results: [] })

    render(
      <NotificationsPanel isAuthenticated={true} alerts={[]} />,
    )

    await waitFor(() => {
      expect(screen.queryByTestId("notification-badge")).toBeNull()
    })
  })

  // ── R-003: Panel ─────────────────────────────────────

  it("R-003.1 click en campana abre panel con secciones", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: MOCK_WATCHLIST })
    apiMocks.assetDetail.mockImplementation((t: string) => {
      if (t === "AAPL") return Promise.resolve(MOCK_ASSET_AAPL)
      return Promise.resolve(MOCK_ASSET_TSLA)
    })
    apiMocks.recentNews.mockResolvedValue({ results: MOCK_NEWS })

    render(
      <NotificationsPanel
        isAuthenticated={true}
        alerts={MOCK_ALERTS_TRIGGERED}
      />,
    )

    await waitFor(() => screen.getByLabelText(/notificaciones/i))
    fireEvent.click(screen.getByLabelText(/notificaciones/i))

    await waitFor(() => {
      expect(screen.getByText("Alertas")).toBeDefined()
    })
  })

  it("R-003.2 click fuera cierra el panel", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: [] })
    apiMocks.recentNews.mockResolvedValue({ results: [] })

    render(
      <NotificationsPanel isAuthenticated={true} alerts={[]} />,
    )

    fireEvent.click(screen.getByLabelText(/notificaciones/i))
    await waitFor(() => screen.getByText(/Ya estás al día/))

    fireEvent.mouseDown(document.body)

    await waitFor(() => {
      expect(screen.queryByText(/Ya estás al día/)).toBeNull()
    })
  })

  // ── R-007: Estado vacío ──────────────────────────────

  it("R-007.1 sin notificaciones muestra 'Ya estás al día'", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: [] })
    apiMocks.recentNews.mockResolvedValue({ results: [] })

    render(
      <NotificationsPanel isAuthenticated={true} alerts={[]} />,
    )

    fireEvent.click(screen.getByLabelText(/notificaciones/i))

    await waitFor(() => {
      expect(screen.getByText(/Ya estás al día/)).toBeDefined()
    })
  })

  // ── R-008: Leídas ────────────────────────────────────

  it("R-008.1 abrir panel marca leídas en localStorage", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: MOCK_WATCHLIST })
    apiMocks.assetDetail.mockImplementation((t: string) => {
      if (t === "AAPL") return Promise.resolve(MOCK_ASSET_AAPL)
      return Promise.resolve(MOCK_ASSET_TSLA)
    })
    apiMocks.recentNews.mockResolvedValue({ results: MOCK_NEWS })

    render(
      <NotificationsPanel
        isAuthenticated={true}
        alerts={MOCK_ALERTS_TRIGGERED}
      />,
    )

    await waitFor(() => screen.getByTestId("notification-badge"))
    fireEvent.click(screen.getByLabelText(/notificaciones/i))

    await waitFor(() => {
      const stored = localStorage.getItem("notifications_read_ids")
      expect(stored).not.toBeNull()
    })
  })

  // ── R-004: Alertas ───────────────────────────────────

  it("R-004.1 alertas disparadas se muestran (máx 3)", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: [] })
    apiMocks.recentNews.mockResolvedValue({ results: [] })

    render(
      <NotificationsPanel
        isAuthenticated={true}
        alerts={MOCK_ALERTS_TRIGGERED}
      />,
    )

    fireEvent.click(screen.getByLabelText(/notificaciones/i))

    await waitFor(() => {
      expect(screen.getByText("Alertas")).toBeDefined()
      expect(screen.getByText(/AAPL/)).toBeDefined()
      expect(screen.getByText(/MSFT/)).toBeDefined()
    })
  })

  it("R-004.3 icono verde (text-positive) al superar y terracota al caer", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: [] })
    apiMocks.recentNews.mockResolvedValue({ results: [] })

    render(
      <NotificationsPanel
        isAuthenticated={true}
        alerts={MOCK_ALERTS_TRIGGERED}
      />,
    )

    fireEvent.click(screen.getByLabelText(/notificaciones/i))

    await waitFor(() => {
      // Misma convención que metric-up/metric-down en Movimientos
      expect(screen.getByText("trending_up").classList).toContain("text-positive")
      expect(screen.getByText("trending_down").classList).toContain("text-accent-terra")
    })
  })

  it("R-004.2 sin alertas disparadas no muestra sección", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: [] })
    apiMocks.recentNews.mockResolvedValue({ results: [] })

    render(
      <NotificationsPanel isAuthenticated={true} alerts={[]} />,
    )

    fireEvent.click(screen.getByLabelText(/notificaciones/i))

    await waitFor(() => {
      expect(screen.queryByText("Alertas")).toBeNull()
    })
  })

  // ── R-005: Noticias ──────────────────────────────────

  it("R-005.1 noticias de favoritos se muestran (máx 4)", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: MOCK_WATCHLIST })
    apiMocks.assetDetail.mockResolvedValue(MOCK_ASSET_AAPL)
    apiMocks.recentNews.mockResolvedValue({ results: MOCK_NEWS })

    render(
      <NotificationsPanel isAuthenticated={true} alerts={[]} />,
    )

    fireEvent.click(screen.getByLabelText(/notificaciones/i))

    await waitFor(() => {
      expect(screen.getByText("Noticias")).toBeDefined()
      expect(screen.getByText(/Apple announces/)).toBeDefined()
      expect(screen.getByText(/Tesla earnings/)).toBeDefined()
    })
    // GOOG news should NOT appear (not in watchlist)
    expect(screen.queryByText(/Google unrelated/)).toBeNull()
  })

  it("R-005.2 sin watchlist no muestra sección noticias", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: [] })
    apiMocks.recentNews.mockResolvedValue({ results: MOCK_NEWS })

    render(
      <NotificationsPanel isAuthenticated={true} alerts={[]} />,
    )

    fireEvent.click(screen.getByLabelText(/notificaciones/i))

    await waitFor(() => {
      expect(screen.queryByText("Noticias")).toBeNull()
    })
  })

  // ── R-006: Movimientos ───────────────────────────────

  it("R-006.1 movimientos > ±2% se muestran (máx 3)", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: MOCK_WATCHLIST })
    apiMocks.assetDetail.mockImplementation((t: string) => {
      if (t === "AAPL") return Promise.resolve(MOCK_ASSET_AAPL) // 3.5%
      if (t === "TSLA") return Promise.resolve(MOCK_ASSET_TSLA) // -0.1%
      return Promise.resolve(null)
    })
    apiMocks.recentNews.mockResolvedValue({ results: [] })

    render(
      <NotificationsPanel isAuthenticated={true} alerts={[]} />,
    )

    fireEvent.click(screen.getByLabelText(/notificaciones/i))

    await waitFor(() => {
      expect(screen.getByText("Movimientos")).toBeDefined()
      // AAPL at 3.5% should show
      expect(screen.getByText(/AAPL/)).toBeDefined()
    })
    // TSLA at -0.1% should NOT show (below threshold)
    expect(screen.queryByText(/TSLA/)).toBeNull()
  })

  it("R-006.2 sin movimientos > ±2% no muestra sección", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: MOCK_WATCHLIST })
    apiMocks.assetDetail.mockImplementation(() =>
      Promise.resolve({ ...MOCK_ASSET_TSLA, change_pct: 0.005 }),
    )
    apiMocks.recentNews.mockResolvedValue({ results: [] })

    render(
      <NotificationsPanel isAuthenticated={true} alerts={[]} />,
    )

    fireEvent.click(screen.getByLabelText(/notificaciones/i))

    await waitFor(() => {
      expect(screen.queryByText("Movimientos")).toBeNull()
    })
  })

  // ── F-034: Gestionar alertas ─────────────────────────

  it("F-034.1 usuario autenticado ve 'Gestionar alertas' y abre el modal de gestión", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: [] })
    apiMocks.recentNews.mockResolvedValue({ results: [] })

    render(<NotificationsPanel isAuthenticated={true} alerts={[]} />)

    fireEvent.click(screen.getByLabelText(/notificaciones/i))
    await waitFor(() => screen.getByText(/Ya estás al día/))

    fireEvent.click(screen.getByRole("button", { name: /gestionar alertas/i }))

    await waitFor(() => {
      expect(apiMocks.listAlerts).toHaveBeenCalled()
      expect(screen.getByText("Gestionar alertas")).toBeInTheDocument()
    })
  })

  it("F-034.2 usuario no autenticado no ve 'Gestionar alertas'", async () => {
    apiMocks.getWatchlist.mockResolvedValue({ items: [] })
    apiMocks.recentNews.mockResolvedValue({ results: [] })

    render(<NotificationsPanel isAuthenticated={false} alerts={[]} />)

    fireEvent.click(screen.getByLabelText(/notificaciones/i))
    await waitFor(() => screen.getByText(/Ya estás al día/))

    expect(screen.queryByRole("button", { name: /gestionar alertas/i })).toBeNull()
  })
})
