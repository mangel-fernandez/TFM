/**
 * Tests F-022 — Portfolio Workspace
 *
 * Spec: proyecto/docs/specs/portfolio-workspace.md
 * Plan: proyecto/progress/plan_portfolio-workspace.md (GATE 1.5)
 * Target: proyecto/src/frontend/app/portfolio/page.tsx + components/portfolio/*
 *
 * Convención: cada `it()` incluye el ID R-00X.Y para trazabilidad Spec ↔ test.
 * Mocks: @/lib/api, @/lib/auth, next/link, next/navigation.
 */

import React from "react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { configure, fireEvent, render, screen, waitFor } from "@testing-library/react"

configure({ asyncUtilTimeout: 3000 })

// ── API mock ──────────────────────────────────────────────────────────────────
const apiMocks = {
  listPortfolios: vi.fn(),
  getPortfolioAssets: vi.fn(),
  createPortfolio: vi.fn(),
  updatePortfolio: vi.fn(),
  deletePortfolio: vi.fn(),
  addAsset: vi.fn(),
  updateAsset: vi.fn(),
  deleteAsset: vi.fn(),
  searchAssets: vi.fn(),
  analyzePortfolio: vi.fn(),
  riskAnalyze: vi.fn(),
  stressTest: vi.fn(),
  rebalance: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    listPortfolios: (...a: unknown[]) => apiMocks.listPortfolios(...a),
    getPortfolioAssets: (...a: unknown[]) => apiMocks.getPortfolioAssets(...a),
    createPortfolio: (...a: unknown[]) => apiMocks.createPortfolio(...a),
    updatePortfolio: (...a: unknown[]) => apiMocks.updatePortfolio(...a),
    deletePortfolio: (...a: unknown[]) => apiMocks.deletePortfolio(...a),
    addAsset: (...a: unknown[]) => apiMocks.addAsset(...a),
    updateAsset: (...a: unknown[]) => apiMocks.updateAsset(...a),
    deleteAsset: (...a: unknown[]) => apiMocks.deleteAsset(...a),
    searchAssets: (...a: unknown[]) => apiMocks.searchAssets(...a),
    analyzePortfolio: (...a: unknown[]) => apiMocks.analyzePortfolio(...a),
    riskAnalyze: (...a: unknown[]) => apiMocks.riskAnalyze(...a),
    stressTest: (...a: unknown[]) => apiMocks.stressTest(...a),
    rebalance: (...a: unknown[]) => apiMocks.rebalance(...a),
    // Stub estático: PerformanceChart pide histórico al montar Holdings;
    // sin datos el gráfico muestra el mensaje de "sin histórico suficiente".
    assetHistory: () => Promise.resolve([]),
  },
}))

// ── Auth mock ─────────────────────────────────────────────────────────────────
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

let currentSearchParams = new URLSearchParams()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => currentSearchParams,
}))

import PortfolioPage from "@/app/portfolio/page"

// currentSearchParams es un mock module-scope compartido entre describes;
// se resetea antes de cada test para que R-002.5/.6 no filtren su ?id= al resto.
beforeEach(() => {
  currentSearchParams = new URLSearchParams()
})

// ── Test data ─────────────────────────────────────────────────────────────────
const MOCK_PORTFOLIOS = [
  { id: "p1", name: "Mi cartera", description: null, is_default: true, asset_count: 3, currency: "EUR", benchmark: "SPY", created_at: "2026-01-01", updated_at: "2026-01-01" },
  { id: "p2", name: "Crypto", description: "Solo crypto", is_default: false, asset_count: 2, currency: "USD", benchmark: null, created_at: "2026-02-01", updated_at: "2026-02-01" },
]

const MOCK_ASSETS = [
  { id: "a1", symbol: "AAPL", asset_type: "stock", name: "Apple Inc", quantity: 10, avg_buy_price: 150, currency: "EUR", notes: null, current_price: 195, gain_pct: 0.30 },
  { id: "a2", symbol: "BTC-USD", asset_type: "crypto", name: "Bitcoin", quantity: 0.5, avg_buy_price: 40000, currency: "USD", notes: null, current_price: 62000, gain_pct: 0.55 },
  { id: "a3", symbol: "SPY", asset_type: "etf", name: "S&P 500 ETF", quantity: 5, avg_buy_price: 450, currency: "EUR", notes: null, current_price: 543, gain_pct: 0.21 },
]

const MOCK_ANALYSIS = {
  sharpe_ratio: 1.25,
  annualized_volatility: 0.18,
  max_drawdown: -0.12,
  total_return: 0.25,
  annualized_return: 0.15,
  top_holding_pct: 45,
  top3_pct: 100,
  hhi: 0.35,
  // F-043: rf del Sharpe, Sortino y VaR 95%
  risk_free_rate: 0.0425,
  sortino_ratio: 1.8,
  var_95: -0.021,
  holdings: [
    { ticker: "AAPL", name: "Apple", weight: 0.45, contribution_risk: 0.08, contribution_return: 0.12 },
    { ticker: "BTC-USD", name: "Bitcoin", weight: 0.30, contribution_risk: 0.15, contribution_return: 0.10 },
    { ticker: "SPY", name: "S&P 500", weight: 0.25, contribution_risk: 0.04, contribution_return: 0.05 },
  ],
}

const MOCK_RISK = {
  hhi: 0.35,
  top_holding_pct: 45,
  top3_pct: 100,
  num_sectors: 3,
  sector_exposure: [
    { sector: "Technology", exposure_pct: 45 },
    { sector: "Cryptocurrency", exposure_pct: 30 },
    { sector: "Index", exposure_pct: 25 },
  ],
  correlation_matrix: [
    { asset_1: "AAPL", asset_2: "SPY", correlation: 0.85 },
  ],
  summary: "Cartera concentrada con alta exposición tecnológica",
}

// ── Tests ─────────────────────────────────────────────────────────────────────

// La simulación anónima usa búsqueda-y-selección (SearchBar) desde el
// rediseño F-037/F-042: se busca un ticker, se pulsa su fila de resultados y
// el activo entra con peso por defecto editable por fila (spinbutton).
async function addSimAsset(ticker: string) {
  const searchInput = screen.getByPlaceholderText(/buscar por ticker o nombre/i)
  fireEvent.change(searchInput, { target: { value: ticker } })
  fireEvent.keyDown(searchInput, { key: "Enter" })
  const row = await screen.findByRole("button", { name: new RegExp(`${ticker} Corp`, "i") })
  fireEvent.click(row)
}

describe("Portfolio Workspace — R-007 Simulación anónima", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    currentUser = null
    apiMocks.analyzePortfolio.mockResolvedValue(MOCK_ANALYSIS)
    apiMocks.searchAssets.mockImplementation((q: string) =>
      Promise.resolve({
        query: q,
        results: [{
          ticker: q.toUpperCase(), name: `${q.toUpperCase()} Corp`,
          type: "stock", price: 100, currency: "USD", change_pct: 0.01,
        }],
      }),
    )
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { })
    vi.spyOn(Storage.prototype, "getItem").mockReturnValue(null)
  })

  it("R-007.1 usuario no autenticado ve modo simulación", async () => {
    render(<PortfolioPage />)
    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: /simulación/i })).toBeDefined()
    })
  })

  it("R-007.2 añadir holdings y analizar llama analyzePortfolio", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByPlaceholderText(/buscar por ticker o nombre/i))

    await addSimAsset("AAPL")
    await addSimAsset("MSFT")

    const weightInputs = screen.getAllByRole("spinbutton")
    expect(weightInputs).toHaveLength(2)
    fireEvent.change(weightInputs[0], { target: { value: "50" } })
    fireEvent.change(weightInputs[1], { target: { value: "50" } })

    fireEvent.click(screen.getByRole("button", { name: /analizar cartera/i }))

    await waitFor(() => {
      expect(apiMocks.analyzePortfolio).toHaveBeenCalledTimes(1)
    })
  })

  it("R-007.3 muestra CTA registro para anónimos", async () => {
    // El CTA de registro es ahora el bloque premium: link a /signup con
    // "Desbloquear Premium Gratis" (rediseño F-037).
    render(<PortfolioPage />)
    await waitFor(() => {
      const cta = screen.getByText(/desbloquear premium/i)
      expect(cta.closest("a")?.getAttribute("href")).toBe("/signup")
    })
  })

  it("R-007 métricas F-043 (Sortino, VaR 95%) visibles tras analizar", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByPlaceholderText(/buscar por ticker o nombre/i))

    await addSimAsset("AAPL")
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "100" } })
    fireEvent.click(screen.getByRole("button", { name: /analizar cartera/i }))

    await waitFor(() => {
      expect(screen.getByText("Sortino Ratio")).toBeInTheDocument()
      expect(screen.getByText(/1[.,]80/)).toBeInTheDocument()
      expect(screen.getByText("VaR 95%")).toBeInTheDocument()
      expect(screen.getByText(/-2[.,]1%/)).toBeInTheDocument()
    })
  })

  it("R-007.4 resultado se guarda en sessionStorage", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByPlaceholderText(/buscar por ticker o nombre/i))

    await addSimAsset("AAPL")
    const weightInput = screen.getByRole("spinbutton")
    fireEvent.change(weightInput, { target: { value: "100" } })
    fireEvent.click(screen.getByRole("button", { name: /analizar cartera/i }))

    await waitFor(() => {
      expect(Storage.prototype.setItem).toHaveBeenCalledWith(
        "portfolio_analysis",
        expect.any(String)
      )
    })
  })
})

describe("Portfolio Workspace — R-002 Lista y selección", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    currentUser = mockUser
    currentSearchParams = new URLSearchParams()
    apiMocks.listPortfolios.mockResolvedValue(MOCK_PORTFOLIOS)
    apiMocks.getPortfolioAssets.mockResolvedValue(MOCK_ASSETS)
  })

  it("R-002.1 renderiza selector con nombres de carteras", async () => {
    render(<PortfolioPage />)
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Mi cartera" })).toBeDefined()
    })
  })

  it("R-002.2 preselecciona la cartera is_default", async () => {
    render(<PortfolioPage />)
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Mi cartera" })).toBeDefined()
      expect(apiMocks.getPortfolioAssets).toHaveBeenCalledWith("p1")
    })
  })

  it("R-002.3 al cambiar selección, carga activos de la cartera elegida", async () => {
    apiMocks.getPortfolioAssets.mockResolvedValueOnce(MOCK_ASSETS).mockResolvedValueOnce([])
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    const cryptoOption = screen.getByText("Crypto")
    fireEvent.click(cryptoOption)

    await waitFor(() => {
      expect(apiMocks.getPortfolioAssets).toHaveBeenCalledWith("p2")
    })
  })

  it("R-002.4 sin carteras → estado vacío con CTA", async () => {
    apiMocks.listPortfolios.mockResolvedValue([])
    render(<PortfolioPage />)
    await waitFor(() => {
      expect(screen.getByText(/crear/i)).toBeDefined()
    })
  })

  it("R-002.5 con ?id= en la URL, selecciona esa cartera en vez de la is_default", async () => {
    currentSearchParams = new URLSearchParams("id=p2")
    apiMocks.getPortfolioAssets.mockResolvedValueOnce([])

    render(<PortfolioPage />)

    await waitFor(() => {
      expect(apiMocks.getPortfolioAssets).toHaveBeenCalledWith("p2")
    })
    expect(apiMocks.getPortfolioAssets).not.toHaveBeenCalledWith("p1")
  })

  it("R-002.6 con ?id= inexistente, cae de vuelta a la cartera is_default", async () => {
    currentSearchParams = new URLSearchParams("id=no-existe")

    render(<PortfolioPage />)

    await waitFor(() => {
      expect(apiMocks.getPortfolioAssets).toHaveBeenCalledWith("p1")
    })
  })
})

describe("Portfolio Workspace — R-003 Crear cartera", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    currentUser = mockUser
    apiMocks.listPortfolios.mockResolvedValue(MOCK_PORTFOLIOS)
    apiMocks.getPortfolioAssets.mockResolvedValue(MOCK_ASSETS)
  })

  it("R-003.1 botón Nueva cartera abre formulario", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    fireEvent.click(screen.getByText(/nueva cartera/i))
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/nombre/i)).toBeDefined()
    })
  })

  it("R-003.2 submit llama createPortfolio y actualiza selector", async () => {
    const newPortfolio = { id: "p3", name: "Nueva", is_default: false, asset_count: 0, currency: "EUR", benchmark: "SPY", created_at: "2026-07-05", updated_at: "2026-07-05" }
    apiMocks.createPortfolio.mockResolvedValue(newPortfolio)
    apiMocks.listPortfolios.mockResolvedValueOnce(MOCK_PORTFOLIOS).mockResolvedValueOnce([...MOCK_PORTFOLIOS, newPortfolio])

    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    fireEvent.click(screen.getByText(/nueva cartera/i))
    await waitFor(() => screen.getByPlaceholderText(/nombre/i))

    fireEvent.change(screen.getByPlaceholderText(/nombre/i), { target: { value: "Nueva" } })
    fireEvent.click(screen.getByText(/crear$/i))

    await waitFor(() => {
      expect(apiMocks.createPortfolio).toHaveBeenCalledWith(expect.objectContaining({ name: "Nueva" }))
    })
  })

  it("R-003.3 error 422 (límite) muestra mensaje", async () => {
    apiMocks.createPortfolio.mockRejectedValue(new Error("Máximo de 5 carteras alcanzado"))

    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    fireEvent.click(screen.getByText(/nueva cartera/i))
    await waitFor(() => screen.getByPlaceholderText(/nombre/i))

    fireEvent.change(screen.getByPlaceholderText(/nombre/i), { target: { value: "Sexta" } })
    fireEvent.click(screen.getByText(/crear$/i))

    await waitFor(() => {
      expect(screen.getByText(/máximo/i)).toBeDefined()
    })
  })
})

describe("Portfolio Workspace — R-004 Añadir activo", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    currentUser = mockUser
    apiMocks.listPortfolios.mockResolvedValue(MOCK_PORTFOLIOS)
    // Solo SPY ya en cartera — AAPL y BTC-USD quedan libres para los tests
    // de "añadir activo nuevo" de este describe (ver ownership check R-004.7/.8).
    apiMocks.getPortfolioAssets.mockResolvedValue([MOCK_ASSETS[2]])
    apiMocks.searchAssets.mockResolvedValue({ query: "AAPL", results: [{ ticker: "AAPL", name: "Apple Inc", type: "stock", price: 195, currency: "USD", change_pct: 0.01 }] })
    apiMocks.addAsset.mockResolvedValue({ id: "a4", symbol: "AAPL", asset_type: "stock", name: "Apple", quantity: 5 })
  })

  it("R-004.1 botón Añadir activo abre modal de búsqueda", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    fireEvent.click(screen.getByText(/añadir activo/i))
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/buscar/i)).toBeDefined()
    })
  })

  it("R-004.2 búsqueda llama searchAssets y muestra resultados", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    fireEvent.click(screen.getByText(/añadir activo/i))
    await waitFor(() => screen.getByPlaceholderText(/buscar/i))

    fireEvent.change(screen.getByPlaceholderText(/buscar/i), { target: { value: "AAPL" } })

    await waitFor(() => {
      expect(apiMocks.searchAssets).toHaveBeenCalledWith("AAPL")
    })
  })

  it("R-004.3 seleccionar resultado pide cantidad y llama addAsset", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    fireEvent.click(screen.getByText(/añadir activo/i))
    await waitFor(() => screen.getByPlaceholderText(/buscar/i))

    fireEvent.change(screen.getByPlaceholderText(/buscar/i), { target: { value: "AAPL" } })

    await waitFor(() => screen.getByRole("button", { name: /Apple Inc/i }))
    fireEvent.click(screen.getByRole("button", { name: /Apple Inc/i }))

    await waitFor(() => screen.getByPlaceholderText(/cantidad/i))
    fireEvent.change(screen.getByPlaceholderText(/cantidad/i), { target: { value: "5" } })

    const confirmButtons = screen.getAllByText(/^añadir$/i)
    fireEvent.click(confirmButtons[confirmButtons.length - 1])

    await waitFor(() => {
      expect(apiMocks.addAsset).toHaveBeenCalledWith("p1", expect.objectContaining({ symbol: "AAPL", quantity: 5 }))
    })
  })

  it("R-004.4 activo crypto detecta asset_type automáticamente", async () => {
    apiMocks.searchAssets.mockResolvedValue({ query: "BTC", results: [{ ticker: "BTC-USD", name: "Bitcoin", type: "crypto", price: 62000, currency: "USD", change_pct: 0.02 }] })
    apiMocks.addAsset.mockResolvedValue({ id: "a5", symbol: "BTC-USD", asset_type: "crypto", name: "Bitcoin", quantity: 1 })

    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    fireEvent.click(screen.getByText(/añadir activo/i))
    await waitFor(() => screen.getByPlaceholderText(/buscar/i))

    fireEvent.change(screen.getByPlaceholderText(/buscar/i), { target: { value: "BTC" } })

    await waitFor(() => screen.getByRole("button", { name: /Bitcoin/i }))
    fireEvent.click(screen.getByRole("button", { name: /Bitcoin/i }))

    await waitFor(() => screen.getByPlaceholderText(/cantidad/i))
    fireEvent.change(screen.getByPlaceholderText(/cantidad/i), { target: { value: "1" } })

    const confirmButtons = screen.getAllByText(/^añadir$/i)
    fireEvent.click(confirmButtons[confirmButtons.length - 1])

    await waitFor(() => {
      expect(apiMocks.addAsset).toHaveBeenCalledWith("p1", expect.objectContaining({ symbol: "BTC-USD", asset_type: "crypto" }))
    })
  })

  it("R-004.5 muestra chips de acceso rápido para varias criptos populares", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    fireEvent.click(screen.getByText(/añadir activo/i))
    await waitFor(() => screen.getByPlaceholderText(/buscar/i))

    expect(screen.getByRole("button", { name: "Bitcoin" })).toBeDefined()
    expect(screen.getByRole("button", { name: "XRP" })).toBeDefined()
    expect(screen.getByRole("button", { name: "Cardano" })).toBeDefined()
    expect(screen.getByRole("button", { name: "Dogecoin" })).toBeDefined()
  })

  it("R-004.6 permite añadir un ticker cripto genérico escrito a mano (fuera de la lista de chips)", async () => {
    apiMocks.searchAssets.mockResolvedValue({ query: "DOT-USD", results: [] })
    apiMocks.addAsset.mockResolvedValue({ id: "a6", symbol: "DOT-USD", asset_type: "crypto", name: "DOT-USD", quantity: 2 })

    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    fireEvent.click(screen.getByText(/añadir activo/i))
    await waitFor(() => screen.getByPlaceholderText(/buscar/i))

    fireEvent.change(screen.getByPlaceholderText(/buscar/i), { target: { value: "DOT-USD" } })

    await waitFor(() => screen.getByRole("button", { name: /DOT-USD/i }))
    fireEvent.click(screen.getByRole("button", { name: /DOT-USD/i }))

    await waitFor(() => screen.getByPlaceholderText(/cantidad/i))
    fireEvent.change(screen.getByPlaceholderText(/cantidad/i), { target: { value: "2" } })

    const confirmButtons = screen.getAllByText(/^añadir$/i)
    fireEvent.click(confirmButtons[confirmButtons.length - 1])

    await waitFor(() => {
      expect(apiMocks.addAsset).toHaveBeenCalledWith("p1", expect.objectContaining({ symbol: "DOT-USD", asset_type: "crypto" }))
    })
  })

  it("R-004.7 marca 'En cartera' un resultado de búsqueda ya poseído y no permite seleccionarlo", async () => {
    apiMocks.searchAssets.mockResolvedValue({ query: "SPY", results: [{ ticker: "SPY", name: "S&P 500 ETF", type: "etf", price: 543, currency: "USD", change_pct: 0.01 }] })

    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    fireEvent.click(screen.getByText(/añadir activo/i))
    await waitFor(() => screen.getByPlaceholderText(/buscar/i))

    fireEvent.change(screen.getByPlaceholderText(/buscar/i), { target: { value: "SPY" } })

    const spyButton = await waitFor(() => screen.getByRole("button", { name: /S&P 500 ETF/i }))
    expect(spyButton).toBeDisabled()
    expect(screen.getByText(/en cartera/i)).toBeDefined()

    fireEvent.click(spyButton)
    // El clic en un resultado deshabilitado no debe avanzar a la pantalla de cantidad
    expect(screen.queryByPlaceholderText(/cantidad/i)).toBeNull()
  })

  it("R-004.8 chip de cripto ya poseída aparece deshabilitado con marca", async () => {
    apiMocks.getPortfolioAssets.mockResolvedValue([MOCK_ASSETS[1]]) // BTC-USD

    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    fireEvent.click(screen.getByText(/añadir activo/i))
    await waitFor(() => screen.getByPlaceholderText(/buscar/i))

    const btcChip = screen.getByRole("button", { name: /Bitcoin/i })
    expect(btcChip).toBeDisabled()
    expect(btcChip.textContent).toContain("✓")

    fireEvent.click(btcChip)
    expect(screen.queryByPlaceholderText(/cantidad/i)).toBeNull()
  })
})

describe("Portfolio Workspace — R-005 Editar/eliminar activo", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    currentUser = mockUser
    apiMocks.listPortfolios.mockResolvedValue(MOCK_PORTFOLIOS)
    apiMocks.getPortfolioAssets.mockResolvedValue(MOCK_ASSETS)
  })

  it("R-005.1 editar cantidad llama updateAsset", async () => {
    apiMocks.updateAsset.mockResolvedValue({ ...MOCK_ASSETS[0], quantity: 20 })

    render(<PortfolioPage />)
    await waitFor(() => screen.getByText("AAPL"))

    const editButtons = screen.getAllByLabelText(/^editar$/i)
    fireEvent.click(editButtons[0])

    await waitFor(() => screen.getByDisplayValue("10"))
    fireEvent.change(screen.getByDisplayValue("10"), { target: { value: "20" } })

    const saveButtons = screen.getAllByText(/guardar/i)
    fireEvent.click(saveButtons[0])

    await waitFor(() => {
      expect(apiMocks.updateAsset).toHaveBeenCalledWith("p1", "a1", expect.objectContaining({ quantity: 20 }))
    })
  })

  it("R-005.3 editar precio medio prellena el valor actual y lo envía en updateAsset", async () => {
    apiMocks.updateAsset.mockResolvedValue({ ...MOCK_ASSETS[0], avg_buy_price: 160 })

    render(<PortfolioPage />)
    await waitFor(() => screen.getByText("AAPL"))

    const editButtons = screen.getAllByLabelText(/^editar$/i)
    fireEvent.click(editButtons[0])

    // El input de precio medio se prellena con el avg_buy_price actual del activo (150).
    const priceInput = await screen.findByDisplayValue("150")
    fireEvent.change(priceInput, { target: { value: "160" } })

    const saveButtons = screen.getAllByText(/guardar/i)
    fireEvent.click(saveButtons[0])

    await waitFor(() => {
      expect(apiMocks.updateAsset).toHaveBeenCalledWith(
        "p1", "a1", expect.objectContaining({ quantity: 10, avg_buy_price: 160 }),
      )
    })
  })

  it("R-005.4 la columna Ganancia usa el mismo estilo de alineación que Precio actual", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByText("AAPL"))

    // gain_pct=0.30 -> fmtPct -> "+30.0%"
    const gainCell = screen.getByText(/\+30[.,]0%/).closest("td")
    expect(gainCell).not.toBeNull()
    // Antes del fix: metric-up/metric-down (flex items-center) rompía el
    // text-right heredado del <td>, desalineando el % frente a Precio actual.
    expect(gainCell?.className).toContain("data-value-sm")
    expect(gainCell?.className).not.toContain("metric-up")
    expect(gainCell?.className).not.toContain("metric-down")
  })

  it("R-005.2 eliminar con confirmación llama deleteAsset", async () => {
    apiMocks.deleteAsset.mockResolvedValue(undefined)

    render(<PortfolioPage />)
    await waitFor(() => screen.getByText("AAPL"))

    const deleteButtons = screen.getAllByLabelText(/eliminar activo/i)
    fireEvent.click(deleteButtons[0])

    await waitFor(() => screen.getByText(/confirmar/i))
    fireEvent.click(screen.getByText(/confirmar/i))

    await waitFor(() => {
      expect(apiMocks.deleteAsset).toHaveBeenCalledWith("p1", "a1")
    })
  })
})

describe("Portfolio Workspace — R-006 Editar/eliminar cartera", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    currentUser = mockUser
    apiMocks.listPortfolios.mockResolvedValue(MOCK_PORTFOLIOS)
    apiMocks.getPortfolioAssets.mockResolvedValue(MOCK_ASSETS)
  })

  it("R-006.1 editar nombre llama updatePortfolio", async () => {
    apiMocks.updatePortfolio.mockResolvedValue({ ...MOCK_PORTFOLIOS[0], name: "Renamed" })

    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    const editPortfolioBtn = screen.getByLabelText(/editar cartera/i)
    fireEvent.click(editPortfolioBtn)

    await waitFor(() => screen.getByDisplayValue("Mi cartera"))
    fireEvent.change(screen.getByDisplayValue("Mi cartera"), { target: { value: "Renamed" } })

    fireEvent.click(screen.getByText(/guardar/i))

    await waitFor(() => {
      expect(apiMocks.updatePortfolio).toHaveBeenCalledWith("p1", expect.objectContaining({ name: "Renamed" }))
    })
  })

  it("R-006.2 eliminar cartera con diálogo llama deletePortfolio", async () => {
    apiMocks.deletePortfolio.mockResolvedValue(undefined)
    apiMocks.listPortfolios.mockResolvedValueOnce(MOCK_PORTFOLIOS).mockResolvedValueOnce([MOCK_PORTFOLIOS[1]])

    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    const deleteBtn = screen.getByLabelText(/eliminar cartera/i)
    fireEvent.click(deleteBtn)

    await waitFor(() => screen.getByText(/confirmar/i))
    fireEvent.click(screen.getByText(/confirmar/i))

    await waitFor(() => {
      expect(apiMocks.deletePortfolio).toHaveBeenCalledWith("p1")
    })
  })

  it("R-006.4 el formulario de edición incluye Divisa (igual que el de alta) y la envía", async () => {
    apiMocks.updatePortfolio.mockResolvedValue({ ...MOCK_PORTFOLIOS[0], currency: "USD" })

    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    fireEvent.click(screen.getByLabelText(/editar cartera/i))
    await waitFor(() => screen.getByDisplayValue("Mi cartera"))

    fireEvent.change(screen.getByLabelText(/divisa de la cartera/i), { target: { value: "USD" } })
    fireEvent.click(screen.getByText(/guardar/i))

    await waitFor(() => {
      expect(apiMocks.updatePortfolio).toHaveBeenCalledWith(
        "p1", expect.objectContaining({ currency: "USD" }),
      )
    })
  })

  it("R-006.5 cambiar de cartera con la edición abierta la cierra (no deja editName/editBenchmark obsoletos)", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    // Abre edición de "Mi cartera" (EUR/SPY) y modifica el nombre sin guardar.
    fireEvent.click(screen.getByLabelText(/editar cartera/i))
    await waitFor(() => screen.getByDisplayValue("Mi cartera"))
    fireEvent.change(screen.getByDisplayValue("Mi cartera"), { target: { value: "Nombre a medias" } })

    // Cambia a la otra cartera desde el selector de pestañas.
    fireEvent.click(screen.getByRole("button", { name: "Crypto" }))

    await waitFor(() => {
      // El formulario de edición se cierra: ya no hay input de nombre.
      expect(screen.queryByLabelText(/nombre de la cartera/i)).not.toBeInTheDocument()
      // La cabecera refleja "Crypto" (USD), no el nombre a medio editar de la anterior.
      expect(screen.getByRole("heading", { name: "Crypto" })).toBeInTheDocument()
      expect(screen.queryByText(/nombre a medias/i)).not.toBeInTheDocument()
    })
  })

  it("R-006.3 tras eliminar, selecciona siguiente cartera", async () => {
    apiMocks.deletePortfolio.mockResolvedValue(undefined)
    apiMocks.listPortfolios.mockResolvedValueOnce(MOCK_PORTFOLIOS).mockResolvedValueOnce([MOCK_PORTFOLIOS[1]])
    apiMocks.getPortfolioAssets.mockResolvedValue([])

    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    const deleteBtn = screen.getByLabelText(/eliminar cartera/i)
    fireEvent.click(deleteBtn)

    await waitFor(() => screen.getByText(/confirmar/i))
    fireEvent.click(screen.getByText(/confirmar/i))

    await waitFor(() => {
      expect(apiMocks.getPortfolioAssets).toHaveBeenCalledWith("p2")
    })
  })
})

describe("Portfolio Workspace — R-009 Pestaña Riesgo", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    currentUser = mockUser
    apiMocks.listPortfolios.mockResolvedValue(MOCK_PORTFOLIOS)
    apiMocks.getPortfolioAssets.mockResolvedValue(MOCK_ASSETS)
    apiMocks.riskAnalyze.mockResolvedValue(MOCK_RISK)
  })

  it("R-009.1 tab Riesgo visible con 2+ activos", async () => {
    render(<PortfolioPage />)
    await waitFor(() => {
      expect(screen.getByText(/riesgo/i)).toBeDefined()
    })
  })

  it("R-009.2 al seleccionar tab, llama riskAnalyze con holdings", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    const riskTab = screen.getAllByText(/riesgo/i).find(el => el.closest("button"))
    if (riskTab) fireEvent.click(riskTab)

    await waitFor(() => {
      expect(apiMocks.riskAnalyze).toHaveBeenCalledTimes(1)
    })
  })

  it("R-009.3 muestra HHI, exposición sectorial y correlaciones", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    const riskTab = screen.getAllByText(/riesgo/i).find(el => el.closest("button"))
    if (riskTab) fireEvent.click(riskTab)

    await waitFor(() => {
      expect(screen.getByText(/0[.,]35/)).toBeDefined()
      expect(screen.getByText(/technology/i)).toBeDefined()
    })
  })
})

describe("Portfolio Workspace — R-010 Stress Test", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    currentUser = mockUser
    apiMocks.listPortfolios.mockResolvedValue(MOCK_PORTFOLIOS)
    apiMocks.getPortfolioAssets.mockResolvedValue(MOCK_ASSETS)
    apiMocks.stressTest.mockResolvedValue([
      { scenario: "Crash", shock_pct: -20, portfolio_impact_pct: -15.5, per_asset: [] },
    ])
  })

  it("R-010.1 tab Stress Test permite añadir escenarios", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    const stressTab = screen.getAllByText(/stress/i).find(el => el.closest("button"))
    if (stressTab) fireEvent.click(stressTab)

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/escenario/i)).toBeDefined()
    })
  })

  it("R-010.2 submit llama stressTest y muestra resultados", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    const stressTab = screen.getAllByText(/stress/i).find(el => el.closest("button"))
    if (stressTab) fireEvent.click(stressTab)

    await waitFor(() => screen.getByPlaceholderText(/escenario/i))

    fireEvent.change(screen.getByPlaceholderText(/escenario/i), { target: { value: "Crash" } })
    fireEvent.change(screen.getByPlaceholderText(/shock/i), { target: { value: "-20" } })

    fireEvent.click(screen.getByRole("button", { name: /^añadir$/i }))

    fireEvent.click(screen.getByText(/ejecutar/i))

    await waitFor(() => {
      expect(apiMocks.stressTest).toHaveBeenCalledWith("p1", expect.objectContaining({
        scenarios: [expect.objectContaining({ name: "Crash", shock_pct: -20 })],
      }))
    })
  })

  it("R-010.3 disclaimer MiFID visible", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    const stressTab = screen.getAllByText(/stress/i).find(el => el.closest("button"))
    if (stressTab) fireEvent.click(stressTab)

    await waitFor(() => screen.getByPlaceholderText(/escenario/i))
    fireEvent.change(screen.getByPlaceholderText(/escenario/i), { target: { value: "Crash" } })
    fireEvent.change(screen.getByPlaceholderText(/shock/i), { target: { value: "-20" } })
    fireEvent.click(screen.getByRole("button", { name: /^añadir$/i }))
    fireEvent.click(screen.getByText(/ejecutar/i))

    await waitFor(() => {
      expect(screen.getByText(/no constituyen/i)).toBeDefined()
    })
  })
})

describe("Portfolio Workspace — R-011 Rebalanceo", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    currentUser = mockUser
    apiMocks.listPortfolios.mockResolvedValue(MOCK_PORTFOLIOS)
    apiMocks.getPortfolioAssets.mockResolvedValue(MOCK_ASSETS)
    apiMocks.rebalance.mockResolvedValue({
      disclaimer: "No constituyen órdenes de compra o venta",
      results: [
        { symbol: "AAPL", current_weight: 0.45, target_weight: 0.33, current_value: 1950, target_value: 1430, delta_units: -2.66, delta_value: -520 },
      ],
    })
  })

  it("R-011.1 tab Rebalanceo muestra formulario pesos objetivo", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    const rebalanceTab = screen.getAllByText(/rebalance/i).find(el => el.closest("button"))
    if (rebalanceTab) fireEvent.click(rebalanceTab)

    await waitFor(() => {
      expect(screen.getByText("Configurador de pesos objetivo")).toBeDefined()
    })
  })

  it("R-011.2 submit llama rebalance y muestra tabla de deltas", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    const rebalanceTab = screen.getAllByText(/rebalance/i).find(el => el.closest("button"))
    if (rebalanceTab) fireEvent.click(rebalanceTab)

    await waitFor(() => screen.getByText("Configurador de pesos objetivo"))

    fireEvent.click(screen.getByRole("button", { name: /calcular rebalanceo/i }))

    await waitFor(() => {
      expect(apiMocks.rebalance).toHaveBeenCalledWith("p1", expect.objectContaining({
        targets: expect.any(Array),
      }))
    })
  })

  it("R-011.3 disclaimer MiFID visible", async () => {
    render(<PortfolioPage />)
    await waitFor(() => screen.getByRole("button", { name: "Mi cartera" }))

    const rebalanceTab = screen.getAllByText(/rebalance/i).find(el => el.closest("button"))
    if (rebalanceTab) fireEvent.click(rebalanceTab)

    await waitFor(() => screen.getByText("Configurador de pesos objetivo"))
    fireEvent.click(screen.getByRole("button", { name: /calcular rebalanceo/i }))

    await waitFor(() => {
      expect(screen.getByText(/no constituyen/i)).toBeDefined()
    })
  })
})
