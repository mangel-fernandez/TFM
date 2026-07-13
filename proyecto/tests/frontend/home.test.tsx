import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen } from "@testing-library/react"

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    },
  },
}))

// F-045: la raíz es condicional — invitado ve LandingPage, autenticado el
// Dashboard. Mock de auth conmutable por test.
const mockUser = { id: "u1", email: "test@test.local" }
let currentUser: typeof mockUser | null = null

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: currentUser, session: null, isLoading: false }),
}))

// LandingPage monta hls.js sobre un <video>; en jsdom basta con declarar el
// motor como no soportado para que el efecto no haga nada.
vi.mock("hls.js", () => ({
  default: { isSupported: () => false },
}))

// LandingPage ahora incluye LangSelector (F-017 R-001: selector de idioma
// también para invitados), que usa useRouter() y setUserLocale — ninguno
// disponible fuera de un Next.js App Router real.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}))
vi.mock("@/lib/locale", () => ({
  setUserLocale: vi.fn().mockResolvedValue(undefined),
}))

vi.mock("@/lib/api", () => ({
  api: {
    batchAssets: vi.fn().mockResolvedValue([]),
    analyzePortfolio: vi.fn().mockResolvedValue(null),
    marketOverview: vi.fn().mockResolvedValue({ indices: [] }),
    listPortfolios: vi.fn().mockResolvedValue([]),
    getPortfolioAssets: vi.fn().mockResolvedValue([]),
    assetDetail: vi.fn().mockResolvedValue(null),
  },
  API_BASE: "http://localhost:8000/api/v1",
}))

import Page from "@/app/page"

describe("Home page (raíz condicional F-045)", () => {
  beforeEach(() => {
    currentUser = null
  })

  it("invitado ve la Landing cinematográfica, no el dashboard", () => {
    render(<Page />)
    // Contenido exclusivo de LandingPage.tsx
    expect(screen.getByText("Monitor de Tensión")).toBeDefined()
    expect(screen.queryByText("Mi Panel")).toBeNull()
  })

  it("usuario autenticado ve el dashboard (Mi Panel)", () => {
    currentUser = mockUser
    render(<Page />)
    // F-023: el título pasó del literal "Dashboard" a la clave i18n
    // dashboard.title ("Mi Panel" en es.json).
    expect(screen.getByText("Mi Panel")).toBeDefined()
  })
})
