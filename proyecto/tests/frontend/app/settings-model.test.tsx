/**
 * Tests F-019 R-006 — Selector de modelo del asistente IA en Ajustes
 *
 * Spec: proyecto/docs/specs/model-selection.md — Escenario R-006
 * Plan: proyecto/progress/plan_model-selection.md (GATE 1.5)
 * Target: proyecto/src/frontend/app/settings/page.tsx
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
  updatePreferences: vi.fn(),
  chatModels: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    userMe: (...args: unknown[]) => apiMocks.userMe(...args),
    updatePreferences: (...args: unknown[]) => apiMocks.updatePreferences(...args),
    chatModels: (...args: unknown[]) => apiMocks.chatModels(...args),
  },
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}))

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: "u-1", email: "ada@example.com" } },
      }),
    },
  },
}))

vi.mock("@/lib/theme/ThemeProvider", () => ({
  useTheme: () => ({ theme: "warm", setTheme: vi.fn() }),
}))

const MODELS_RESPONSE = {
  default: "nvidia/nemotron-3.5-lightning-30b-a3b",
  models: [
    { id: "nvidia/nemotron-3.5-lightning-30b-a3b", label: "Nemotron 3.5 Lightning", description: "MoE compacto y muy rápido. Opción por defecto." },
    { id: "nvidia/nemotron-3.5-super-vl-120b-a12b", label: "Nemotron 3.5 Super 120B", description: "Mayor calidad de respuesta con tiempos similares." },
    { id: "qwen/qwen4-35b-a3b", label: "Qwen4 35B", description: "Redacción cuidada; puede tardar bastante bajo carga." },
  ],
}

function meResponse(llmModel: string | null = null) {
  return {
    profile: { id: "u-1", display_name: null, currency: "EUR", risk_profile: null, created_at: "2026-06-30T00:00:00Z" },
    preferences: {
      theme: "light",
      language: "es",
      default_portfolio_id: null,
      llm_model: llmModel,
      onboarding_completed: true,
    },
  }
}

async function loadSettingsPage() {
  const mod = await import("@/app/settings/page")
  return mod.default
}

describe("R-006 — Selector de modelo del asistente IA en Ajustes", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    apiMocks.userMe.mockResolvedValue(meResponse())
    apiMocks.chatModels.mockResolvedValue(MODELS_RESPONSE)
    apiMocks.updatePreferences.mockResolvedValue(meResponse().preferences)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it("R-006.1 — renderiza la sección con las opciones de GET /chat/models (label + description)", async () => {
    const SettingsPage = await loadSettingsPage()
    render(<SettingsPage />)

    await waitFor(() => {
      // Título actual de la sección (es.json settings.ai_model_title,
      // renombrado en el rediseño F-037).
      expect(screen.getByText(/motor de inferencia cuantitativa/i)).toBeInTheDocument()
    })
    await waitFor(() => {
      expect(screen.getByText("Nemotron 3.5 Lightning")).toBeInTheDocument()
    })
    expect(screen.getByText("Nemotron 3.5 Super 120B")).toBeInTheDocument()
    expect(screen.getByText("Qwen4 35B")).toBeInTheDocument()
    expect(screen.getByText(/compacto y muy rápido/i)).toBeInTheDocument()
  })

  it("R-006.2 — sin preferencia se marca el default; con preferencia, la del usuario", async () => {
    // Caso 1: sin preferencia → default marcado.
    const SettingsPage = await loadSettingsPage()
    const { unmount } = render(<SettingsPage />)

    await waitFor(() => {
      expect(screen.getByRole("radio", { name: /nemotron 3\.5 lightning/i })).toHaveAttribute("aria-checked", "true")
    })
    unmount()

    // Caso 2: preferencia guardada → esa opción marcada.
    vi.resetModules()
    apiMocks.userMe.mockResolvedValue(meResponse("qwen/qwen4-35b-a3b"))
    const SettingsPage2 = await loadSettingsPage()
    render(<SettingsPage2 />)

    await waitFor(() => {
      expect(screen.getByRole("radio", { name: /qwen4 35b/i })).toHaveAttribute("aria-checked", "true")
    })
  })

  it("R-006.3 — elegir un modelo llama a api.updatePreferences({ llm_model })", async () => {
    const SettingsPage = await loadSettingsPage()
    render(<SettingsPage />)

    await waitFor(() => {
      expect(screen.getByText("Qwen4 35B")).toBeInTheDocument()
    })
    await act(async () => {
      fireEvent.click(screen.getByRole("radio", { name: /qwen4 35b/i }))
    })

    await waitFor(() => {
      expect(apiMocks.updatePreferences).toHaveBeenCalledTimes(1)
    })
    expect(apiMocks.updatePreferences.mock.calls[0][0]).toEqual({
      llm_model: "qwen/qwen4-35b-a3b",
    })
  })

  it("R-006.4 — la nota de velocidad variable está visible", async () => {
    const SettingsPage = await loadSettingsPage()
    render(<SettingsPage />)

    await waitFor(() => {
      expect(
        screen.getByText(/la velocidad de respuesta varía según la carga del servicio/i)
      ).toBeInTheDocument()
    })
  })

  it("R-006.5 — si GET /chat/models falla, muestra estado de error sin romper la página", async () => {
    apiMocks.chatModels.mockRejectedValue(new Error("network"))
    const SettingsPage = await loadSettingsPage()
    render(<SettingsPage />)

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/no se pudo cargar/i)
    })
    // El resto de la página sigue viva (p. ej. la sección Idioma).
    expect(screen.getByText(/^idioma$/i)).toBeInTheDocument()
  })
})
