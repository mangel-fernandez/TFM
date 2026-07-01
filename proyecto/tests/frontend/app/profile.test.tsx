/**
 * Tests F-012 R-008 — Página /profile (ProfileView, ExportDataButton, DeleteAccountModal)
 *
 * Spec: proyecto/docs/specs/auth-frontend.md — Escenario R-008 (sub-escenarios .1, .1b, .2, .3, .4)
 * Targets (NO existen aún → rojo válido por ausencia de lógica):
 *   - proyecto/src/frontend/app/profile/page.tsx
 *   - proyecto/src/frontend/components/profile/ProfileView.tsx
 *   - proyecto/src/frontend/components/profile/ExportDataButton.tsx
 *   - proyecto/src/frontend/components/profile/DeleteAccountModal.tsx
 *
 * Convención: cada `it()` incluye el ID R-008.X para trazabilidad Spec ↔ test.
 * Mocks:
 *   - `@/lib/auth/useAuth` — hook fake configurable (guest o autenticado).
 *   - `next/navigation` — router observable para R-008.2 (redirect Guest → /login).
 *   - `next/link` — <a> nativo.
 *   - `globalThis.fetch` — spy para GET /api/v1/user/me + PATCH /api/v1/user/profile.
 */

import React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"

// ─────────────────────────────────────────────────────────────────────────────
// Mocks
// ─────────────────────────────────────────────────────────────────────────────
const useAuthMock = vi.fn()

vi.mock("@/lib/auth/useAuth", () => {
  return {
    useAuth: (...args: unknown[]) => useAuthMock(...args),
    default: (...args: unknown[]) => useAuthMock(...args),
  }
})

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
    usePathname: () => "/profile",
  }
})

vi.mock("next/link", () => {
  return {
    default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
      <a href={href} {...(rest as Record<string, unknown>)}>
        {children}
      </a>
    ),
  }
})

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
function authedState(email = "ada@example.com") {
  const signOut = vi.fn().mockResolvedValue({ error: null })
  return {
    user: {
      id: "00000000-0000-0000-0000-000000000001",
      email,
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
    signOut,
    __signOut: signOut,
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

async function loadProfilePage() {
  const mod = await import("@/app/profile/page")
  return mod.default
}

function installFetchMock(opts: { exportFails?: boolean; deleteFails?: boolean; patchFails?: boolean } = {}) {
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
          risk_profile: "moderate",
          created_at: "2026-05-01T12:00:00Z",
        },
        preferences: {
          theme: "light",
          language: "es",
          default_portfolio_id: null,
          onboarding_completed: true,
        },
      }
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    }

    if (url.includes("/api/v1/user/profile") && method === "PATCH") {
      if (opts.patchFails) return new Response(JSON.stringify({ detail: "boom" }), { status: 500 })
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }

    if (url.includes("/api/v1/user/export") && method === "GET") {
      if (opts.exportFails) return new Response(JSON.stringify({ detail: "boom" }), { status: 500 })
      return new Response(JSON.stringify({ profile: {}, version: "1.0" }), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": 'attachment; filename="portfolio-export-2026-07-01.json"',
        },
      })
    }

    if (url.includes("/api/v1/user/account") && method === "DELETE") {
      if (opts.deleteFails) return new Response(JSON.stringify({ detail: "boom" }), { status: 500 })
      return new Response(null, { status: 204 })
    }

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

describe("R-008 — Página /profile", () => {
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
  // R-008.1 — Visualización de datos básicos: email, currency, risk_profile
  // ───────────────────────────────────────────────────────────────────────
  it("R-008.1 — renderiza email, currency (EUR) y risk_profile (moderate) desde GET /api/v1/user/me", async () => {
    useAuthMock.mockReturnValue(authedState("ada@example.com"))
    installFetchMock()

    const ProfilePage = await loadProfilePage()
    await act(async () => {
      render(<ProfilePage />)
    })

    await waitFor(() => {
      expect(screen.getByText(/ada@example\.com/i)).toBeInTheDocument()
    })
    await waitFor(() => {
      expect(screen.getByText(/EUR/)).toBeInTheDocument()
    })
    await waitFor(() => {
      expect(screen.getByText(/moderate|moderado/i)).toBeInTheDocument()
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-008.1b — Edición inline: click Editar → cambiar divisa → Guardar → PATCH profile
  // ───────────────────────────────────────────────────────────────────────
  it("R-008.1b — click Editar → cambiar divisa a USD → Guardar dispara PATCH /api/v1/user/profile con currency=USD", async () => {
    useAuthMock.mockReturnValue(authedState())
    const fetchSpy = installFetchMock()

    const ProfilePage = await loadProfilePage()
    await act(async () => {
      render(<ProfilePage />)
    })

    // Espera a que la vista cargue los datos.
    await waitFor(() => {
      expect(screen.getByText(/EUR/)).toBeInTheDocument()
    })

    // Click en "Editar" (aceptamos varias variantes).
    const editButtons = screen.getAllByRole("button", { name: /editar|edit/i })
    await act(async () => {
      fireEvent.click(editButtons[0])
    })

    // Cambiar la divisa. Aceptamos <select> o click en opción USD.
    const usdOption =
      screen.queryByLabelText(/USD/i) ??
      screen.queryByRole("option", { name: /USD/i }) ??
      screen.queryByRole("radio", { name: /USD/i }) ??
      screen.queryByText(/^USD$/i)
    if (usdOption) {
      await act(async () => {
        fireEvent.click(usdOption as HTMLElement)
      })
    } else {
      // Fallback: hay un <select> con name="currency".
      const sel = document.querySelector('select[name="currency"]') as HTMLSelectElement | null
      if (sel) {
        await act(async () => {
          fireEvent.change(sel, { target: { value: "USD" } })
        })
      }
    }

    // Click en "Guardar".
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /guardar|save/i }))
    })

    await waitFor(() => {
      const calls = fetchCalls(fetchSpy)
      const patch = calls.find((c) => c.method === "PATCH" && c.url.includes("/api/v1/user/profile"))
      expect(patch).toBeTruthy()
      expect(patch!.body).toMatch(/USD/)
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-008.2 — Ruta protegida: Guest → redirect a /login?next=/profile
  // ───────────────────────────────────────────────────────────────────────
  it("R-008.2 — Guest en /profile es redirigido a /login?next=/profile", async () => {
    useAuthMock.mockReturnValue(guestState())
    installFetchMock()

    const ProfilePage = await loadProfilePage()
    await act(async () => {
      render(<ProfilePage />)
    })

    await waitFor(() => {
      const pushed = navMocks.push.mock.calls.concat(navMocks.replace.mock.calls)
      expect(
        pushed.some((c) => typeof c[0] === "string" && (c[0] as string).startsWith("/login") && (c[0] as string).includes("next="))
      ).toBe(true)
      // El parámetro next debe apuntar a /profile (encoded o crudo).
      expect(
        pushed.some((c) => typeof c[0] === "string" && ((c[0] as string).includes("/profile") || (c[0] as string).includes("%2Fprofile")))
      ).toBe(true)
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-008.4 — Acceso a derechos GDPR: Export (descarga) + Delete (abre modal)
  // ───────────────────────────────────────────────────────────────────────
  it("R-008.4 — botones GDPR visibles: Export dispara GET /api/v1/user/export; Delete abre modal", async () => {
    useAuthMock.mockReturnValue(authedState())
    const fetchSpy = installFetchMock()

    // El componente usará URL.createObjectURL para disparar la descarga; lo stub-eamos.
    const createObjSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:https://test/fake-object-url")
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined)

    const ProfilePage = await loadProfilePage()
    await act(async () => {
      render(<ProfilePage />)
    })

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /exportar|descargar mis datos|export/i })).toBeInTheDocument()
    })
    expect(screen.getByRole("button", { name: /eliminar mi cuenta|eliminar cuenta|delete account/i })).toBeInTheDocument()

    // Click en Export → dispara GET /api/v1/user/export.
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /exportar|descargar mis datos|export/i }))
    })

    await waitFor(() => {
      const calls = fetchCalls(fetchSpy)
      expect(calls.some((c) => c.method === "GET" && c.url.includes("/api/v1/user/export"))).toBe(true)
    })

    // El componente debe haber orquestado la descarga (createObjectURL debe haberse usado
    // — no exigimos revoke inmediato porque puede diferirse).
    await waitFor(() => {
      expect(createObjSpy).toHaveBeenCalled()
    })

    // Click en Eliminar → abre modal con input "escribe ELIMINAR".
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /eliminar mi cuenta|eliminar cuenta|delete account/i }))
    })

    await waitFor(() => {
      // El modal debe contener el copy "ELIMINAR" como palabra a escribir para confirmar.
      const modalContent =
        screen.queryByText(/escribe ELIMINAR|type DELETE|escribe "ELIMINAR"/i) ??
        screen.queryByText(/ELIMINAR/i)
      expect(modalContent).not.toBeNull()
    })

    revokeSpy.mockRestore()
    createObjSpy.mockRestore()
  })
})
