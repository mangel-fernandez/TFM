/**
 * Tests F-016 — Buscador global de activos en el Topbar
 *
 * Spec: proyecto/docs/specs/topbar-global-search.md
 * Plan: proyecto/progress/plan_topbar-global-search.md (GATE 1.5)
 * Target: proyecto/src/frontend/components/topbar/GlobalSearch.tsx
 *
 * Convención: cada `it()` incluye el ID R-00X.Y para trazabilidad Spec ↔ test.
 * Mocks: @/lib/api, next/navigation. localStorage real de jsdom (limpiado por test).
 */

import React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"

const apiMocks = {
  searchAssets: vi.fn(),
  batchAssets: vi.fn(),
  assetHistory: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    searchAssets: (...args: unknown[]) => apiMocks.searchAssets(...args),
    batchAssets: (...args: unknown[]) => apiMocks.batchAssets(...args),
    assetHistory: (...args: unknown[]) => apiMocks.assetHistory(...args),
  },
}))

const navMocks = { push: vi.fn() }

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: (...args: unknown[]) => navMocks.push(...args) }),
}))

const RECENTS_KEY = "topbar-recent-searches"

const BTC = {
  ticker: "BTC-USD",
  name: "Bitcoin",
  type: "crypto",
  price: 54785.6,
  currency: "EUR",
  change_pct: 1.89,
}
const AAPL = {
  ticker: "AAPL",
  name: "Apple Inc.",
  type: "stock",
  price: 213.1,
  currency: "USD",
  change_pct: -0.42,
}
const NULLS = {
  ticker: "XXX",
  name: "Sin Datos SA",
  type: "stock",
  price: null,
  currency: null,
  change_pct: null,
}

async function loadGlobalSearch() {
  const mod = await import("@/components/topbar/GlobalSearch")
  return mod.default
}

function getInput() {
  return screen.getByRole("combobox", { name: /buscar activos/i })
}

describe("F-016 — GlobalSearch en el Topbar", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    localStorage.clear()
    apiMocks.searchAssets.mockResolvedValue({ query: "", results: [] })
    apiMocks.batchAssets.mockResolvedValue([])
    apiMocks.assetHistory.mockResolvedValue([])
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  // ── R-001 — apertura y cierre ────────────────────────────────────────────

  it("R-001.1 — click/foco en el input abre el panel", async () => {
    const GlobalSearch = await loadGlobalSearch()
    render(<GlobalSearch />)

    expect(screen.queryByText(/busca activos, mercados y más/i)).toBeNull()
    await act(async () => {
      fireEvent.focus(getInput())
    })
    // Sin recientes: estado vacío discreto dentro del panel.
    expect(screen.getByText(/busca activos, mercados y más/i)).toBeInTheDocument()
  })

  it("R-001.2 — Ctrl+K abre el panel (y el hint del atajo es visible)", async () => {
    const GlobalSearch = await loadGlobalSearch()
    render(<GlobalSearch />)

    expect(screen.getByText(/ctrl\+k/i)).toBeInTheDocument()
    await act(async () => {
      fireEvent.keyDown(document, { key: "k", ctrlKey: true })
    })
    expect(getInput()).toHaveAttribute("aria-expanded", "true")
  })

  it("R-001.3 — Esc cierra el panel", async () => {
    const GlobalSearch = await loadGlobalSearch()
    render(<GlobalSearch />)

    await act(async () => {
      fireEvent.focus(getInput())
    })
    expect(getInput()).toHaveAttribute("aria-expanded", "true")
    await act(async () => {
      fireEvent.keyDown(document, { key: "Escape" })
    })
    expect(getInput()).toHaveAttribute("aria-expanded", "false")
  })

  it("R-001.4 — click fuera cierra el panel", async () => {
    const GlobalSearch = await loadGlobalSearch()
    render(
      <div>
        <GlobalSearch />
        <button type="button">fuera</button>
      </div>
    )

    await act(async () => {
      fireEvent.focus(getInput())
    })
    expect(getInput()).toHaveAttribute("aria-expanded", "true")
    await act(async () => {
      fireEvent.mouseDown(screen.getByRole("button", { name: "fuera" }))
    })
    expect(getInput()).toHaveAttribute("aria-expanded", "false")
  })

  // ── R-002 — búsqueda live con debounce ───────────────────────────────────

  it("R-002.1 — teclear 'bitc' produce UNA llamada tras el debounce, no una por tecla", async () => {
    vi.useFakeTimers()
    const GlobalSearch = await loadGlobalSearch()
    apiMocks.searchAssets.mockResolvedValue({ query: "bitc", results: [BTC] })
    render(<GlobalSearch />)

    const input = getInput()
    await act(async () => {
      fireEvent.focus(input)
    })
    for (const partial of ["b", "bi", "bit", "bitc"]) {
      await act(async () => {
        fireEvent.change(input, { target: { value: partial } })
      })
    }
    expect(apiMocks.searchAssets).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(350)
    })
    expect(apiMocks.searchAssets).toHaveBeenCalledTimes(1)
    expect(apiMocks.searchAssets).toHaveBeenCalledWith("bitc")
  })

  it("R-002.2 — con menos de 2 caracteres no se llama a la API", async () => {
    vi.useFakeTimers()
    const GlobalSearch = await loadGlobalSearch()
    render(<GlobalSearch />)

    const input = getInput()
    await act(async () => {
      fireEvent.focus(input)
      fireEvent.change(input, { target: { value: "b" } })
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500)
    })
    expect(apiMocks.searchAssets).not.toHaveBeenCalled()
  })

  it("R-002.3 — error de la API muestra mensaje dentro del panel sin crash", async () => {
    const GlobalSearch = await loadGlobalSearch()
    apiMocks.searchAssets.mockRejectedValue(new Error("API caída"))
    render(<GlobalSearch />)

    const input = getInput()
    await act(async () => {
      fireEvent.focus(input)
      fireEvent.change(input, { target: { value: "bitcoin" } })
    })
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/api caída|error/i)
    })
    expect(getInput()).toHaveAttribute("aria-expanded", "true")
  })

  it("R-002.4 — búsqueda sin resultados muestra el estado vacío", async () => {
    const GlobalSearch = await loadGlobalSearch()
    apiMocks.searchAssets.mockResolvedValue({ query: "zzzz", results: [] })
    render(<GlobalSearch />)

    const input = getInput()
    await act(async () => {
      fireEvent.focus(input)
      fireEvent.change(input, { target: { value: "zzzz" } })
    })
    await waitFor(() => {
      expect(screen.getByText(/no se encontraron resultados/i)).toBeInTheDocument()
    })
  })

  // ── R-003 — resultados con precio y navegación ───────────────────────────

  it("R-003.1 — la fila muestra ticker, nombre, tipo, precio y variación coloreada ('—' si null)", async () => {
    const GlobalSearch = await loadGlobalSearch()
    apiMocks.searchAssets.mockResolvedValue({ query: "x", results: [BTC, AAPL, NULLS] })
    render(<GlobalSearch />)

    const input = getInput()
    await act(async () => {
      fireEvent.focus(input)
      fireEvent.change(input, { target: { value: "bitcoin" } })
    })
    await waitFor(() => {
      expect(screen.getByText("Bitcoin")).toBeInTheDocument()
    })
    expect(screen.getByText("BTC-USD")).toBeInTheDocument()
    expect(screen.getByText(/crypto/i)).toBeInTheDocument()
    expect(screen.getByText(/\+1\.89%/)).toBeInTheDocument()
    expect(screen.getByText(/-0\.42%/)).toBeInTheDocument()
    // Nulls → "—" en precio y variación.
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2)
    // Color: metric-up para positiva, metric-down para negativa.
    expect(screen.getByText(/\+1\.89%/).className).toMatch(/metric-up/)
    expect(screen.getByText(/-0\.42%/).className).toMatch(/metric-down/)
  })

  it("R-003.2 — click en un resultado navega a /asset/{ticker} y cierra el panel", async () => {
    const GlobalSearch = await loadGlobalSearch()
    apiMocks.searchAssets.mockResolvedValue({ query: "x", results: [BTC] })
    render(<GlobalSearch />)

    const input = getInput()
    await act(async () => {
      fireEvent.focus(input)
      fireEvent.change(input, { target: { value: "bitcoin" } })
    })
    await waitFor(() => {
      expect(screen.getByText("Bitcoin")).toBeInTheDocument()
    })
    await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: /bitcoin/i }))
    })
    expect(navMocks.push).toHaveBeenCalledWith("/asset/BTC-USD")
    expect(getInput()).toHaveAttribute("aria-expanded", "false")
  })

  // ── R-004 — navegación por teclado ───────────────────────────────────────

  it("R-004.1 — ↓↓ + Enter navega al segundo resultado; roles listbox/option con aria-selected", async () => {
    const GlobalSearch = await loadGlobalSearch()
    apiMocks.searchAssets.mockResolvedValue({ query: "x", results: [BTC, AAPL] })
    render(<GlobalSearch />)

    const input = getInput()
    await act(async () => {
      fireEvent.focus(input)
      fireEvent.change(input, { target: { value: "bit" } })
    })
    await waitFor(() => {
      expect(screen.getByRole("listbox")).toBeInTheDocument()
    })
    const options = screen.getAllByRole("option")
    expect(options).toHaveLength(2)
    expect(options[0]).toHaveAttribute("aria-selected", "true")

    await act(async () => {
      fireEvent.keyDown(input, { key: "ArrowDown" })
    })
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true")

    // ↓ en el último no se sale de rango; ↑ vuelve; Enter navega al seleccionado.
    await act(async () => {
      fireEvent.keyDown(input, { key: "ArrowDown" })
    })
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true")
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" })
    })
    expect(navMocks.push).toHaveBeenCalledWith("/asset/AAPL")
  })

  // ── R-005 — búsquedas recientes ──────────────────────────────────────────

  it("R-005.1 — al abrir sin query muestra recientes con precios refrescados vía UNA llamada a batchAssets", async () => {
    localStorage.setItem(
      RECENTS_KEY,
      JSON.stringify([
        { ticker: "BTC-USD", name: "Bitcoin", type: "crypto" },
        { ticker: "AAPL", name: "Apple Inc.", type: "stock" },
      ])
    )
    apiMocks.batchAssets.mockResolvedValue([BTC, AAPL])
    const GlobalSearch = await loadGlobalSearch()
    render(<GlobalSearch />)

    await act(async () => {
      fireEvent.focus(getInput())
    })
    expect(screen.getByText(/búsquedas recientes/i)).toBeInTheDocument()
    expect(screen.getByText("Bitcoin")).toBeInTheDocument()
    expect(screen.getByText("Apple Inc.")).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText(/\+1\.89%/)).toBeInTheDocument()
    })
    expect(apiMocks.batchAssets).toHaveBeenCalledTimes(1)
    expect(apiMocks.batchAssets).toHaveBeenCalledWith(["BTC-USD", "AAPL"])
  })

  it("R-005.2 — seleccionar un activo lo registra en recientes (dedup, más reciente primero, máx 5)", async () => {
    localStorage.setItem(
      RECENTS_KEY,
      JSON.stringify([
        { ticker: "A", name: "A", type: "stock" },
        { ticker: "B", name: "B", type: "stock" },
        { ticker: "C", name: "C", type: "stock" },
        { ticker: "D", name: "D", type: "stock" },
        { ticker: "AAPL", name: "Apple Inc.", type: "stock" },
      ])
    )
    const GlobalSearch = await loadGlobalSearch()
    apiMocks.searchAssets.mockResolvedValue({ query: "x", results: [AAPL] })
    render(<GlobalSearch />)

    const input = getInput()
    await act(async () => {
      fireEvent.focus(input)
      fireEvent.change(input, { target: { value: "apple" } })
    })
    await waitFor(() => {
      expect(screen.getByRole("option", { name: /apple/i })).toBeInTheDocument()
    })
    await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: /apple/i }))
    })

    const stored = JSON.parse(localStorage.getItem(RECENTS_KEY) ?? "[]") as Array<{ ticker: string }>
    expect(stored).toHaveLength(5) // máx 5, sin duplicar AAPL
    expect(stored[0].ticker).toBe("AAPL") // más reciente primero
    expect(stored.filter((r) => r.ticker === "AAPL")).toHaveLength(1) // dedup
    expect(stored.map((r) => r.ticker)).toEqual(["AAPL", "A", "B", "C", "D"])
  })

  it("R-005.3 — 'Borrar' vacía la lista y el localStorage", async () => {
    localStorage.setItem(
      RECENTS_KEY,
      JSON.stringify([{ ticker: "BTC-USD", name: "Bitcoin", type: "crypto" }])
    )
    const GlobalSearch = await loadGlobalSearch()
    render(<GlobalSearch />)

    await act(async () => {
      fireEvent.focus(getInput())
    })
    expect(screen.getByText("Bitcoin")).toBeInTheDocument()

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /borrar/i }))
    })
    expect(screen.queryByText("Bitcoin")).toBeNull()
    expect(localStorage.getItem(RECENTS_KEY)).toBeNull()
    expect(screen.getByText(/busca activos, mercados y más/i)).toBeInTheDocument()
  })

  // ── R-006 — sparkline con degradación silenciosa ─────────────────────────

  it("R-006.1 — con history disponible la fila reciente muestra el sparkline", async () => {
    localStorage.setItem(
      RECENTS_KEY,
      JSON.stringify([{ ticker: "BTC-USD", name: "Bitcoin", type: "crypto" }])
    )
    apiMocks.batchAssets.mockResolvedValue([BTC])
    apiMocks.assetHistory.mockResolvedValue([
      { date: "2026-06-01", open: 1, high: 1, low: 1, close: 50000, volume: 1 },
      { date: "2026-06-15", open: 1, high: 1, low: 1, close: 52000, volume: 1 },
      { date: "2026-07-01", open: 1, high: 1, low: 1, close: 54785, volume: 1 },
    ])
    const GlobalSearch = await loadGlobalSearch()
    render(<GlobalSearch />)

    await act(async () => {
      fireEvent.focus(getInput())
    })
    await waitFor(() => {
      expect(screen.getByTestId("sparkline")).toBeInTheDocument()
    })
    expect(apiMocks.assetHistory).toHaveBeenCalledWith("BTC-USD", "1mo")
  })

  it("R-006.2 — si assetHistory falla, la fila se muestra sin sparkline y sin error visible", async () => {
    localStorage.setItem(
      RECENTS_KEY,
      JSON.stringify([{ ticker: "BTC-USD", name: "Bitcoin", type: "crypto" }])
    )
    apiMocks.batchAssets.mockResolvedValue([BTC])
    apiMocks.assetHistory.mockRejectedValue(new Error("history caída"))
    const GlobalSearch = await loadGlobalSearch()
    render(<GlobalSearch />)

    await act(async () => {
      fireEvent.focus(getInput())
    })
    // La fila se pinta completa (precio refrescado), sin sparkline ni alerta.
    await waitFor(() => {
      expect(screen.getByText(/\+1\.89%/)).toBeInTheDocument()
    })
    expect(screen.getByText("Bitcoin")).toBeInTheDocument()
    expect(screen.queryByTestId("sparkline")).toBeNull()
    expect(screen.queryByRole("alert")).toBeNull()
  })
})
