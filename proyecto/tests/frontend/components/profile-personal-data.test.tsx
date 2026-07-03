/**
 * Tests F-015 R-006 — Datos personales en ProfileView
 *
 * Spec: proyecto/docs/specs/profile-personal-data.md — Escenario R-006
 * Plan: proyecto/progress/plan_profile-personal-data.md (GATE 1.5 aprobado)
 * Target: proyecto/src/frontend/components/profile/ProfileView.tsx
 *
 * Convención: cada `it()` incluye el ID R-006.X para trazabilidad Spec ↔ test.
 */

import React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"

// ─────────────────────────────────────────────────────────────────────────────
// Mocks
// ─────────────────────────────────────────────────────────────────────────────
const apiMocks = {
  userMe: vi.fn(),
  updateProfile: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    userMe: (...args: unknown[]) => apiMocks.userMe(...args),
    updateProfile: (...args: unknown[]) => apiMocks.updateProfile(...args),
  },
}))

vi.mock("@/lib/auth/useAuth", () => {
  const impl = () => ({
    user: { id: "u-1", email: "ada@example.com" },
    session: { access_token: "TOKEN_X" },
    isLoading: false,
    signOut: vi.fn(),
  })
  return { useAuth: impl, default: impl }
})

// GDPR children — irrelevantes para R-006, se stubbean.
vi.mock("@/components/profile/ExportDataButton", () => ({
  ExportDataButton: () => <button type="button">Descargar mis datos</button>,
}))
vi.mock("@/components/profile/DeleteAccountModal", () => ({
  DeleteAccountModal: () => null,
}))

function meResponse(overrides: Record<string, unknown> = {}) {
  return {
    profile: {
      id: "u-1",
      display_name: null,
      first_name: null,
      last_name: null,
      birth_date: null,
      currency: "EUR",
      risk_profile: "moderate",
      created_at: "2026-06-30T00:00:00Z",
      ...overrides,
    },
    preferences: {
      theme: "light",
      language: "es",
      default_portfolio_id: null,
      onboarding_completed: true,
    },
  }
}

async function loadProfileView() {
  const mod = await import("@/components/profile/ProfileView")
  return mod.ProfileView ?? mod.default
}

describe("R-006 — Datos personales en ProfileView", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    apiMocks.userMe.mockResolvedValue(meResponse())
    apiMocks.updateProfile.mockResolvedValue(meResponse().profile)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it("R-006.1 — muestra filas Nombre/Apellidos/Fecha de nacimiento con '—' si vacías", async () => {
    const ProfileView = await loadProfileView()
    render(<ProfileView />)

    await waitFor(() => {
      expect(screen.getByText(/^nombre$/i)).toBeInTheDocument()
    })
    expect(screen.getByText(/^apellidos$/i)).toBeInTheDocument()
    expect(screen.getByText(/fecha de nacimiento/i)).toBeInTheDocument()

    // Vacíos → placeholder "—" (al menos 3: nombre, apellidos, fecha).
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(3)
  })

  it("R-006.1b — con datos informados los muestra (fecha localizada o ISO)", async () => {
    apiMocks.userMe.mockResolvedValue(
      meResponse({
        first_name: "Miguel",
        last_name: "Fernández García",
        birth_date: "1985-03-14",
      })
    )
    const ProfileView = await loadProfileView()
    render(<ProfileView />)

    await waitFor(() => {
      expect(screen.getByText("Miguel")).toBeInTheDocument()
    })
    expect(screen.getByText("Fernández García")).toBeInTheDocument()
    // Aceptamos ISO o formato localizado es-ES.
    expect(screen.getByText(/1985-03-14|14\/0?3\/1985/)).toBeInTheDocument()
  })

  it("R-006.2 — modo edición: inputs de texto para nombre/apellidos y un input type=date", async () => {
    const ProfileView = await loadProfileView()
    render(<ProfileView />)

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /editar/i })).toBeInTheDocument()
    })
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /editar/i }))
    })

    const nombre = screen.getByLabelText(/^nombre$/i) as HTMLInputElement
    const apellidos = screen.getByLabelText(/^apellidos$/i) as HTMLInputElement
    const fecha = screen.getByLabelText(/fecha de nacimiento/i) as HTMLInputElement

    expect(nombre.type).toBe("text")
    expect(apellidos.type).toBe("text")
    expect(fecha.type).toBe("date")
  })

  it("R-006.3 — Guardar envía PATCH con first_name/last_name/birth_date y refresca", async () => {
    const ProfileView = await loadProfileView()
    render(<ProfileView />)

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /editar/i })).toBeInTheDocument()
    })
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /editar/i }))
    })

    fireEvent.change(screen.getByLabelText(/^nombre$/i), { target: { value: "Miguel" } })
    fireEvent.change(screen.getByLabelText(/^apellidos$/i), { target: { value: "Fernández García" } })
    fireEvent.change(screen.getByLabelText(/fecha de nacimiento/i), { target: { value: "1985-03-14" } })

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /guardar/i }))
    })

    await waitFor(() => {
      expect(apiMocks.updateProfile).toHaveBeenCalledTimes(1)
    })
    const payload = apiMocks.updateProfile.mock.calls[0][0] as Record<string, unknown>
    expect(payload.first_name).toBe("Miguel")
    expect(payload.last_name).toBe("Fernández García")
    expect(payload.birth_date).toBe("1985-03-14")

    // Refresco: userMe se llama de nuevo tras guardar (carga inicial + reload).
    await waitFor(() => {
      expect(apiMocks.userMe.mock.calls.length).toBeGreaterThanOrEqual(2)
    })
  })

  it("R-006.4 — error del backend se muestra y los valores tecleados no se pierden", async () => {
    apiMocks.updateProfile.mockRejectedValue(new Error("birth_date must be between 1900-01-01 and today"))
    const ProfileView = await loadProfileView()
    render(<ProfileView />)

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /editar/i })).toBeInTheDocument()
    })
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /editar/i }))
    })

    fireEvent.change(screen.getByLabelText(/^nombre$/i), { target: { value: "Miguel" } })
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /guardar/i }))
    })

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/birth_date|error|no se pudo/i)
    })
    // Sigue en modo edición y conserva lo tecleado.
    expect((screen.getByLabelText(/^nombre$/i) as HTMLInputElement).value).toBe("Miguel")
  })
})
