import { describe, it, expect, vi } from "vitest"
import { render, screen } from "@testing-library/react"

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    },
  },
}))

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: null, session: null, isLoading: false }),
}))

vi.mock("@/lib/api", () => ({
  api: {
    batchAssets: vi.fn().mockResolvedValue([]),
    analyzePortfolio: vi.fn().mockResolvedValue(null),
    marketOverview: vi.fn().mockResolvedValue({ indices: [] }),
    listPortfolios: vi.fn().mockResolvedValue([]),
  },
  API_BASE: "http://localhost:8000/api/v1",
}))

import Page from "@/app/page"

describe("Home page", () => {
  it("renders the dashboard heading", () => {
    render(<Page />)
    expect(screen.getByText("Dashboard")).toBeDefined()
  })
})
