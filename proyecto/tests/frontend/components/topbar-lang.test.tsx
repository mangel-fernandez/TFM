/**
 * Tests F-017 — R-001 Selector de idioma en Topbar
 *
 * Spec: proyecto/docs/specs/notifications-panel.md
 * Target: proyecto/src/frontend/components/topbar/LangSelector.tsx
 */

import React from "react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"

const apiMocks = {
  updatePreferences: vi.fn(),
  userMe: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    updatePreferences: (...args: unknown[]) => apiMocks.updatePreferences(...args),
    userMe: (...args: unknown[]) => apiMocks.userMe(...args),
  },
}))

// F-023: LangSelector usa useRouter().refresh() tras cambiar el locale y
// setUserLocale (server action de cookie) — ninguno disponible en jsdom.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}))
vi.mock("@/lib/locale", () => ({
  setUserLocale: vi.fn().mockResolvedValue(undefined),
  getUserLocale: vi.fn().mockResolvedValue("es"),
}))

import LangSelector from "@/components/topbar/LangSelector"

describe("LangSelector — R-001", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMocks.updatePreferences.mockResolvedValue({})
    apiMocks.userMe.mockResolvedValue({
      profile: { id: "u1", currency: "EUR", risk_profile: null, created_at: "" },
      preferences: { theme: "warm", language: "es", onboarding_completed: true },
    })
  })

  it("R-001.1 usuario autenticado ve el botón bandera", () => {
    render(<LangSelector isAuthenticated={true} />)
    const btn = screen.getByLabelText(/idioma/i)
    expect(btn).toBeDefined()
    expect(btn.querySelector("svg")).not.toBeNull()
  })

  it("R-001.2 click abre dropdown con ES y EN", () => {
    render(<LangSelector isAuthenticated={true} />)
    fireEvent.click(screen.getByLabelText(/idioma/i))
    expect(screen.getByText("Español")).toBeDefined()
    expect(screen.getByText("English")).toBeDefined()
  })

  it("R-001.3 seleccionar idioma llama updatePreferences", async () => {
    render(<LangSelector isAuthenticated={true} />)
    fireEvent.click(screen.getByLabelText(/idioma/i))
    fireEvent.click(screen.getByText("English"))
    await waitFor(() => {
      expect(apiMocks.updatePreferences).toHaveBeenCalledWith({ language: "en" })
    })
  })

  it("R-001.4 usuario no autenticado sí ve el selector (Landing Page incluida), pero no persiste en BBDD", async () => {
    render(<LangSelector isAuthenticated={false} />)
    const btn = screen.getByLabelText(/idioma/i)
    expect(btn).not.toBeNull()

    fireEvent.click(btn)
    fireEvent.click(screen.getByText("English"))

    // El cambio de idioma (cookie) sí ocurre, pero sin sesión no hay
    // llamada a updatePreferences (no hay perfil en BBDD donde guardarlo).
    await waitFor(() => {
      expect(apiMocks.updatePreferences).not.toHaveBeenCalled()
    })
  })
})
