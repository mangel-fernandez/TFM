/**
 * Tests F-012 R-007 — Onboarding 3 pasos (/onboarding + OnboardingWizard + steps)
 *
 * Spec: proyecto/docs/specs/auth-frontend.md — Escenario R-007 (sub-escenarios .1 a .8)
 * Targets (NO existen aún → rojo válido por ausencia de lógica):
 *   - proyecto/src/frontend/app/onboarding/page.tsx
 *   - proyecto/src/frontend/components/onboarding/OnboardingWizard.tsx
 *   - proyecto/src/frontend/components/onboarding/OnboardingStepCurrency.tsx
 *   - proyecto/src/frontend/components/onboarding/OnboardingStepRisk.tsx
 *   - proyecto/src/frontend/components/onboarding/OnboardingStepImportPortfolio.tsx
 *   - proyecto/src/frontend/components/onboarding/OnboardingNav.tsx
 *
 * Convención: cada `it()` incluye el ID R-007.X para trazabilidad Spec ↔ test.
 * Mocks:
 *   - `@/lib/auth/useAuth` — hook fake con user autenticado; `signOut` disponible.
 *   - `next/navigation` — `useRouter().push/replace` observable.
 *   - `next/link` — <a> nativo.
 *   - `globalThis.fetch` — spied para verificar los PATCH a /api/v1/user/profile y /api/v1/user/preferences.
 */

import React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"

// ─────────────────────────────────────────────────────────────────────────────
// Mock de @/lib/auth/useAuth — cada test configura `useAuthMock.mockReturnValue`.
// ─────────────────────────────────────────────────────────────────────────────
const useAuthMock = vi.fn()

vi.mock("@/lib/auth/useAuth", () => {
  return {
    useAuth: (...args: unknown[]) => useAuthMock(...args),
    default: (...args: unknown[]) => useAuthMock(...args),
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// Mock de next/navigation — router observable.
// ─────────────────────────────────────────────────────────────────────────────
const navMocks = {
  push: vi.fn(),
  replace: vi.fn(),
}

vi.mock("next/navigation", () => {
  return {
    useRouter: () => ({
      push: (...args: unknown[]) => navMocks.push(...args),
      replace: (...args: unknown[]) => navMocks.replace(...args),
    }),
    useSearchParams: () => new URLSearchParams(""),
    usePathname: () => "/onboarding",
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// Mock de next/link — <a> nativo.
// ─────────────────────────────────────────────────────────────────────────────
vi.mock("next/link", () => {
  return {
    default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
      <a href={href} {...(rest as Record<string, unknown>)}>
        {children}
      </a>
    ),
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// Mock de @/lib/supabase (por si OnboardingWizard/hooks lo importan al margen).
// ─────────────────────────────────────────────────────────────────────────────
vi.mock("@/lib/supabase", () => {
  return {
    supabase: {
      auth: {
        getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: "TOKEN_X" } } }),
      },
    },
  }
})

// Helpers ─────────────────────────────────────────────────────────────────────
function authedState(prefs: { onboarding_completed?: boolean } = {}) {
  return {
    user: {
      id: "00000000-0000-0000-0000-000000000001",
      email: "ada@example.com",
      app_metadata: {},
      user_metadata: {},
      aud: "authenticated",
      created_at: new Date().toISOString(),
    },
    session: { access_token: "TOKEN_X" },
    isLoading: false,
    signInWithPassword: vi.fn(),
    signInWithOtp: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    // Extensión opcional del contrato: si la implementación decide exponer preferences
    // desde el hook, el test la contempla; si no, ProfileView/Wizard leen vía GET /user/me.
    preferences: { onboarding_completed: prefs.onboarding_completed ?? false },
  }
}

function guestState() {
  return {
    user: null,
    session: null,
    isLoading: false,
    signInWithPassword: vi.fn(),
    signInWithOtp: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn().mockResolvedValue({ error: null }),
  }
}

async function loadOnboardingPage() {
  const mod = await import("@/app/onboarding/page")
  return mod.default
}

/**
 * Instala un mock de fetch que:
 *  - responde GET /user/me con `onboarding_completed` según flag,
 *  - responde OK a PATCH /user/profile y PATCH /user/preferences.
 * Devuelve el spy para que cada test pueda inspeccionar llamadas.
 */
function installFetchMock(opts: { onboardingCompleted?: boolean; failPatch?: boolean } = {}) {
  const spy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : (input as Request).url
    const method = (init?.method ?? "GET").toUpperCase()

    if (url.includes("/api/v1/user/me") && method === "GET") {
      const body = {
        profile: {
          id: "00000000-0000-0000-0000-000000000001",
          email: "ada@example.com",
          display_name: null,
          currency: "EUR",
          risk_profile: null,
          created_at: "2026-06-30T00:00:00Z",
        },
        preferences: {
          theme: "light",
          language: "es",
          default_portfolio_id: null,
          onboarding_completed: !!opts.onboardingCompleted,
        },
      }
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    }

    if (url.includes("/api/v1/user/profile") && method === "PATCH") {
      if (opts.failPatch) {
        return new Response(JSON.stringify({ detail: "boom" }), { status: 500 })
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }
    if (url.includes("/api/v1/user/preferences") && method === "PATCH") {
      if (opts.failPatch) {
        return new Response(JSON.stringify({ detail: "boom" }), { status: 500 })
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }

    // fallback ok — cualquier otra llamada devuelve 200 vacío.
    return new Response(JSON.stringify({}), { status: 200 })
  })
  vi.spyOn(globalThis, "fetch").mockImplementation(spy as unknown as typeof fetch)
  return spy
}

function fetchCalls(spy: ReturnType<typeof installFetchMock>) {
  return spy.mock.calls.map((c) => {
    const url =
      typeof c[0] === "string"
        ? (c[0] as string)
        : c[0] instanceof URL
          ? c[0].toString()
          : ((c[0] as Request).url as string)
    const init = (c[1] ?? {}) as RequestInit
    return {
      url,
      method: (init.method ?? "GET").toUpperCase(),
      body: init.body ? String(init.body) : undefined,
    }
  })
}

describe("R-007 — Onboarding 3 pasos", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    useAuthMock.mockReset()
    navMocks.push.mockReset()
    navMocks.replace.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-007.1 — Entrada tras verificar email: paso 1 visible; si ya completado, redirect a /
  // ───────────────────────────────────────────────────────────────────────
  it("R-007.1 — entrada tras verificar email muestra paso 1 (divisa)", async () => {
    useAuthMock.mockReturnValue(authedState({ onboarding_completed: false }))
    installFetchMock({ onboardingCompleted: false })

    const OnboardingPage = await loadOnboardingPage()
    await act(async () => {
      render(<OnboardingPage />)
    })

    // Paso 1 = divisa. Aceptamos varios copys razonables.
    await waitFor(() => {
      expect(screen.getByText(/divisa|moneda|paso 1|currency/i)).toBeInTheDocument()
    })

    // El botón "Siguiente" (o equivalente) debe existir en el wizard.
    expect(
      screen.getByRole("button", { name: /siguiente|next/i })
    ).toBeInTheDocument()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-007.2 — Paso 1 (divisa) → click Siguiente → paso 2 visible
  // ───────────────────────────────────────────────────────────────────────
  it("R-007.2 — seleccionar divisa y pulsar Siguiente navega a paso 2 (perfil de riesgo)", async () => {
    useAuthMock.mockReturnValue(authedState())
    installFetchMock({ onboardingCompleted: false })

    const OnboardingPage = await loadOnboardingPage()
    await act(async () => {
      render(<OnboardingPage />)
    })

    // Localiza input/opción USD (o EUR) y selecciónalo.
    // Aceptamos radio, dropdown o click sobre texto de la opción.
    const usd =
      screen.queryByLabelText(/USD/i) ??
      screen.queryByRole("radio", { name: /USD/i }) ??
      screen.queryByRole("option", { name: /USD/i }) ??
      screen.queryByText(/^USD$/i)
    expect(usd).not.toBeNull()
    await act(async () => {
      fireEvent.click(usd as HTMLElement)
    })

    const next = screen.getByRole("button", { name: /siguiente|next/i })
    await act(async () => {
      fireEvent.click(next)
    })

    // Paso 2 = perfil de riesgo. Verificamos heading del componente.
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /ajustes de inversión/i })
      ).toBeInTheDocument()
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-007.3 — Paso 2 (perfil de riesgo) → click Siguiente → paso 3 visible
  // ───────────────────────────────────────────────────────────────────────
  it("R-007.3 — seleccionar perfil de riesgo y pulsar Siguiente navega a paso 3 (importar cartera)", async () => {
    useAuthMock.mockReturnValue(authedState())
    installFetchMock({ onboardingCompleted: false })

    const OnboardingPage = await loadOnboardingPage()
    await act(async () => {
      render(<OnboardingPage />)
    })

    // Avanza del paso 1 (divisa) sin persistir usando "Saltar paso".
    const skip1 = screen.getByRole("button", { name: /saltar paso|omitir paso|skip step/i })
    await act(async () => {
      fireEvent.click(skip1)
    })

    // Paso 2: seleccionar perfil "moderate".
    await waitFor(() => {
      expect(
        screen.queryByLabelText(/moderate|moderado/i) ??
          screen.queryByRole("radio", { name: /moderate|moderado/i }) ??
          screen.queryByText(/moderate|moderado/i)
      ).not.toBeNull()
    })
    const moderate =
      screen.queryByLabelText(/moderate|moderado/i) ??
      screen.queryByRole("radio", { name: /moderate|moderado/i }) ??
      screen.queryByText(/moderate|moderado/i)
    await act(async () => {
      fireEvent.click(moderate as HTMLElement)
    })

    const next = screen.getByRole("button", { name: /siguiente|next/i })
    await act(async () => {
      fireEvent.click(next)
    })

    // Paso 3 = importar cartera.
    await waitFor(() => {
      expect(
        screen.getByText(/importar cartera|importar|cartera|portfolio|paso 3/i)
      ).toBeInTheDocument()
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-007.4 — Paso 3 → Finalizar: PATCH profile + PATCH preferences (onboarding_completed=true) + redirect /
  // ───────────────────────────────────────────────────────────────────────
  it("R-007.4 — Finalizar en paso 3 llama PATCH /api/v1/user/profile + PATCH /api/v1/user/preferences y redirige a /", async () => {
    useAuthMock.mockReturnValue(authedState())
    const fetchSpy = installFetchMock({ onboardingCompleted: false })

    const OnboardingPage = await loadOnboardingPage()
    await act(async () => {
      render(<OnboardingPage />)
    })

    // Paso 1: EUR + Siguiente.
    const eur =
      screen.queryByLabelText(/EUR/i) ??
      screen.queryByRole("radio", { name: /EUR/i }) ??
      screen.queryByText(/^EUR$/i)
    if (eur) {
      await act(async () => {
        fireEvent.click(eur as HTMLElement)
      })
    }
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /siguiente|next/i }))
    })

    // Paso 2: conservative + Siguiente.
    await waitFor(() =>
      expect(
        screen.queryByLabelText(/conservative|conservador/i) ??
          screen.queryByRole("radio", { name: /conservative|conservador/i }) ??
          screen.queryByText(/conservative|conservador/i)
      ).not.toBeNull()
    )
    const cons =
      screen.queryByLabelText(/conservative|conservador/i) ??
      screen.queryByRole("radio", { name: /conservative|conservador/i }) ??
      screen.queryByText(/conservative|conservador/i)
    await act(async () => {
      fireEvent.click(cons as HTMLElement)
    })
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /siguiente|next/i }))
    })

    // Paso 3: pulsar Finalizar (sin importar cartera).
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /finalizar|terminar|finish/i })
      ).toBeInTheDocument()
    )
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /finalizar|terminar|finish/i }))
    })

    await waitFor(() => {
      const calls = fetchCalls(fetchSpy)
      // Debe haber al menos un PATCH a /api/v1/user/profile con currency y risk_profile.
      const patchProfile = calls.find(
        (c) => c.method === "PATCH" && c.url.includes("/api/v1/user/profile")
      )
      expect(patchProfile).toBeTruthy()
      expect(patchProfile!.body).toMatch(/EUR/)
      expect(patchProfile!.body).toMatch(/conservative/)

      // Debe haber un PATCH a /api/v1/user/preferences con onboarding_completed=true.
      const patchPrefs = calls.find(
        (c) => c.method === "PATCH" && c.url.includes("/api/v1/user/preferences")
      )
      expect(patchPrefs).toBeTruthy()
      expect(patchPrefs!.body).toMatch(/"onboarding_completed"\s*:\s*true/)
    })

    // Redirección a "/" (dashboard) tras finalizar sin cartera.
    await waitFor(() => {
      const pushed = navMocks.push.mock.calls.concat(navMocks.replace.mock.calls)
      expect(pushed.some((c) => c[0] === "/")).toBe(true)
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-007.5 — "Saltar todo" desde paso 1: PATCH preferences (only), NO PATCH profile, redirect /
  // ───────────────────────────────────────────────────────────────────────
  it("R-007.5 — 'Saltar todo' desde paso 1 solo llama PATCH /api/v1/user/preferences (onboarding_completed=true) y NO PATCH /api/v1/user/profile", async () => {
    useAuthMock.mockReturnValue(authedState())
    const fetchSpy = installFetchMock({ onboardingCompleted: false })

    const OnboardingPage = await loadOnboardingPage()
    await act(async () => {
      render(<OnboardingPage />)
    })

    // "Saltar todo" / "Saltar onboarding" siempre visible desde el paso 1.
    const skipAll = screen.getByRole("button", { name: /saltar todo|saltar onboarding|skip all/i })
    await act(async () => {
      fireEvent.click(skipAll)
    })

    await waitFor(() => {
      const calls = fetchCalls(fetchSpy)
      const patchPrefs = calls.find(
        (c) => c.method === "PATCH" && c.url.includes("/api/v1/user/preferences")
      )
      expect(patchPrefs).toBeTruthy()
      expect(patchPrefs!.body).toMatch(/"onboarding_completed"\s*:\s*true/)

      const patchProfile = calls.find(
        (c) => c.method === "PATCH" && c.url.includes("/api/v1/user/profile")
      )
      expect(patchProfile).toBeUndefined()
    })

    await waitFor(() => {
      const pushed = navMocks.push.mock.calls.concat(navMocks.replace.mock.calls)
      expect(pushed.some((c) => c[0] === "/")).toBe(true)
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-007.5b — "Saltar todo" desde paso 2/3: PATCH profile con datos parciales + PATCH preferences + redirect /
  // ───────────────────────────────────────────────────────────────────────
  it("R-007.5b — 'Saltar todo' desde paso 2 llama PATCH /api/v1/user/profile con lo capturado + PATCH /api/v1/user/preferences", async () => {
    useAuthMock.mockReturnValue(authedState())
    const fetchSpy = installFetchMock({ onboardingCompleted: false })

    const OnboardingPage = await loadOnboardingPage()
    await act(async () => {
      render(<OnboardingPage />)
    })

    // Paso 1: seleccionar EUR y Siguiente → captura currency.
    const eur =
      screen.queryByLabelText(/EUR/i) ??
      screen.queryByRole("radio", { name: /EUR/i }) ??
      screen.queryByText(/^EUR$/i)
    if (eur) {
      await act(async () => {
        fireEvent.click(eur as HTMLElement)
      })
    }
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /siguiente|next/i }))
    })

    // Paso 2: "Saltar todo" (perfil de riesgo NO seleccionado).
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /saltar todo|saltar onboarding|skip all/i })
      ).toBeInTheDocument()
    )
    const skipAll = screen.getByRole("button", { name: /saltar todo|saltar onboarding|skip all/i })
    await act(async () => {
      fireEvent.click(skipAll)
    })

    await waitFor(() => {
      const calls = fetchCalls(fetchSpy)
      // PATCH profile con currency=EUR (risk_profile NO va porque no se seleccionó).
      const patchProfile = calls.find(
        (c) => c.method === "PATCH" && c.url.includes("/api/v1/user/profile")
      )
      expect(patchProfile).toBeTruthy()
      expect(patchProfile!.body).toMatch(/EUR/)
      // PATCH preferences con onboarding_completed=true.
      const patchPrefs = calls.find(
        (c) => c.method === "PATCH" && c.url.includes("/api/v1/user/preferences")
      )
      expect(patchPrefs).toBeTruthy()
      expect(patchPrefs!.body).toMatch(/"onboarding_completed"\s*:\s*true/)
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-007.5c — Saltar paso intermedio: paso 1 saltado, paso 2 con valor → payload no incluye currency
  // ───────────────────────────────────────────────────────────────────────
  it("R-007.5c — saltar paso 1 y completar paso 2 NO envía currency en PATCH /api/v1/user/profile", async () => {
    useAuthMock.mockReturnValue(authedState())
    const fetchSpy = installFetchMock({ onboardingCompleted: false })

    const OnboardingPage = await loadOnboardingPage()
    await act(async () => {
      render(<OnboardingPage />)
    })

    // Paso 1: Saltar paso.
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /saltar paso|omitir paso|skip step/i }))
    })

    // Paso 2: seleccionar aggressive + Siguiente.
    await waitFor(() =>
      expect(
        screen.queryByLabelText(/aggressive|agresivo/i) ??
          screen.queryByRole("radio", { name: /aggressive|agresivo/i }) ??
          screen.queryByText(/aggressive|agresivo/i)
      ).not.toBeNull()
    )
    const aggr =
      screen.queryByLabelText(/aggressive|agresivo/i) ??
      screen.queryByRole("radio", { name: /aggressive|agresivo/i }) ??
      screen.queryByText(/aggressive|agresivo/i)
    await act(async () => {
      fireEvent.click(aggr as HTMLElement)
    })
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /siguiente|next/i }))
    })

    // Paso 3: Finalizar.
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /finalizar|terminar|finish/i })
      ).toBeInTheDocument()
    )
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /finalizar|terminar|finish/i }))
    })

    await waitFor(() => {
      const calls = fetchCalls(fetchSpy)
      const patchProfile = calls.find(
        (c) => c.method === "PATCH" && c.url.includes("/api/v1/user/profile")
      )
      expect(patchProfile).toBeTruthy()
      // Debe contener risk_profile pero NO currency (paso 1 saltado).
      expect(patchProfile!.body).toMatch(/aggressive/)
      expect(patchProfile!.body).not.toMatch(/"currency"/)
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-007.6 — Si onboarding_completed=true → redirect inmediato a /
  // ───────────────────────────────────────────────────────────────────────
  it("R-007.6 — con user_preferences.onboarding_completed=true, /onboarding redirige a /", async () => {
    useAuthMock.mockReturnValue(authedState({ onboarding_completed: true }))
    installFetchMock({ onboardingCompleted: true })

    const OnboardingPage = await loadOnboardingPage()
    await act(async () => {
      render(<OnboardingPage />)
    })

    await waitFor(() => {
      const pushed = navMocks.push.mock.calls.concat(navMocks.replace.mock.calls)
      expect(pushed.some((c) => c[0] === "/")).toBe(true)
    })

    // Sanity: NO se ha invocado ningún PATCH sin acción de usuario.
    // (Sin assert de fetch spy porque puede haber GET /me legítimo.)
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-007.7 — Error de red en cualquier paso: toast/inline + datos NO se pierden
  // ───────────────────────────────────────────────────────────────────────
  it("R-007.7 — PATCH que falla muestra mensaje de error y NO redirige (datos capturados persisten en UI)", async () => {
    useAuthMock.mockReturnValue(authedState())
    installFetchMock({ onboardingCompleted: false, failPatch: true })

    const OnboardingPage = await loadOnboardingPage()
    await act(async () => {
      render(<OnboardingPage />)
    })

    // Paso 1: seleccionar EUR y click Siguiente (que dispara PATCH profile → falla).
    const eur =
      screen.queryByLabelText(/EUR/i) ??
      screen.queryByRole("radio", { name: /EUR/i }) ??
      screen.queryByText(/^EUR$/i)
    if (eur) {
      await act(async () => {
        fireEvent.click(eur as HTMLElement)
      })
    }
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /siguiente|next/i }))
    })

    // Mensaje de error visible (toast o inline).
    await waitFor(() => {
      expect(
        screen.getByText(/no se pudo guardar|error|int[eé]ntalo de nuevo/i)
      ).toBeInTheDocument()
    })

    // NO redirect a "/" tras error.
    expect(navMocks.push.mock.calls.every((c) => c[0] !== "/")).toBe(true)
    expect(navMocks.replace.mock.calls.every((c) => c[0] !== "/")).toBe(true)
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-007.8 — onboarding_completed es monotónicamente TRUE: no hay control en la UI para revertirlo
  // ───────────────────────────────────────────────────────────────────────
  it("R-007.8 — la UI no ofrece ningún control para poner onboarding_completed=false", async () => {
    useAuthMock.mockReturnValue(authedState({ onboarding_completed: true }))
    installFetchMock({ onboardingCompleted: true })

    const OnboardingPage = await loadOnboardingPage()
    await act(async () => {
      render(<OnboardingPage />)
    })

    // Aunque el usuario ya lo completó, NO puede haber botones tipo "Reiniciar onboarding"
    // ni checkboxes tipo "Marcar como no completado". Sanity: buscamos ese lenguaje y NO debe estar.
    expect(screen.queryByRole("button", { name: /reiniciar onboarding|restart onboarding|marcar como no completado/i })).toBeNull()
    expect(screen.queryByLabelText(/onboarding_completed = false|marcar como no completado/i)).toBeNull()
  })

  // ───────────────────────────────────────────────────────────────────────
  // Sanity extra: Guest en /onboarding NO se muestra al usuario sin sesión.
  // (Complementa R-009.3 — pero probamos aquí porque la página es la misma.)
  // ───────────────────────────────────────────────────────────────────────
  it("R-007 sanity — Guest en /onboarding es redirigido a /login?next=/onboarding", async () => {
    useAuthMock.mockReturnValue(guestState())
    installFetchMock({ onboardingCompleted: false })

    const OnboardingPage = await loadOnboardingPage()
    await act(async () => {
      render(<OnboardingPage />)
    })

    await waitFor(() => {
      const pushed = navMocks.push.mock.calls.concat(navMocks.replace.mock.calls)
      expect(
        pushed.some(
          (c) => typeof c[0] === "string" && (c[0] as string).startsWith("/login") && (c[0] as string).includes("next=")
        )
      ).toBe(true)
    })
  })
})
