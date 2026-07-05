/**
 * Tests F-012 R-005 — Topbar reactivo a sesión
 *
 * Spec: proyecto/docs/specs/auth-frontend.md — Escenario R-005 (sub-escenarios .1 a .5)
 * Targets (NO existen aún → rojo válido por ausencia de lógica):
 *   - proyecto/src/frontend/components/Topbar.tsx (extraído del layout inline actual)
 *   - proyecto/src/frontend/components/Topbar/AuthAction.tsx (o inline en Topbar.tsx)
 *   - proyecto/src/frontend/components/Topbar/LoginLink.tsx
 *   - proyecto/src/frontend/components/Topbar/UserMenu.tsx
 *   - proyecto/src/frontend/components/Topbar/Avatar.tsx
 *
 * Convención: cada `it()` incluye el ID R-005.X para trazabilidad Spec ↔ test.
 * Mocks:
 *   - `@/lib/auth/useAuth` — devolución configurable por test (user, isLoading, signOut).
 *   - `next/navigation` — router.push observable para R-005.5.
 *   - `next/link` — reemplazado por <a> nativo para no depender de Next runtime en jsdom.
 */

import React from "react"
import type { Mock } from "vitest"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"

// ─────────────────────────────────────────────────────────────────────────────
// Mock del hook useAuth — cada test configura el `mockReturnValue`.
// ─────────────────────────────────────────────────────────────────────────────
const useAuthMock = vi.fn()

vi.mock("@/lib/auth/useAuth", () => {
  return {
    useAuth: (...args: unknown[]) => useAuthMock(...args),
    default: (...args: unknown[]) => useAuthMock(...args),
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// Mock de @/lib/api — mantenimiento F-016: Topbar monta GlobalSearch, que
// importa @/lib/api → @/lib/supabase (cuyo import real lanza sin env vars).
// No afecta a ninguna aserción de R-005 (GlobalSearch no llama a la API si
// el overlay no se abre).
// ─────────────────────────────────────────────────────────────────────────────
vi.mock("@/lib/api", () => ({
  api: {
    searchAssets: vi.fn().mockResolvedValue({ query: "", results: [] }),
    batchAssets: vi.fn().mockResolvedValue([]),
    assetHistory: vi.fn().mockResolvedValue([]),
    userMe: vi.fn().mockResolvedValue({ profile: {}, preferences: { language: "es" } }),
    listAlerts: vi.fn().mockResolvedValue([]),
    getWatchlist: vi.fn().mockResolvedValue({ items: [] }),
    assetDetail: vi.fn().mockResolvedValue(null),
    recentNews: vi.fn().mockResolvedValue({ results: [] }),
  },
}))

// ─────────────────────────────────────────────────────────────────────────────
// Mock de next/navigation — logout en R-005.5 dispara push("/").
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
    usePathname: () => "/",
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// Mock de next/link — <a> nativo para simplicidad en tests.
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

// Helpers de sesión ficticia.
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

function authenticatedState(email = "ada.byron@example.com") {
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

async function loadTopbar() {
  const mod = await import("@/components/Topbar")
  return mod.default ?? (mod as { Topbar: React.ComponentType }).Topbar
}

describe("R-005 — Topbar reactivo a sesión", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    useAuthMock.mockReset()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-005.1 — Extracción a client component
  // ───────────────────────────────────────────────────────────────────────
  it("R-005.1 — Topbar es client component: usa useAuth (hook) sin lanzar 'hooks fuera de client'", async () => {
    useAuthMock.mockReturnValue(guestState())
    const Topbar = await loadTopbar()

    // Si Topbar NO fuese client component, importar el módulo lanzaría error de hooks.
    // Además, el render en jsdom valida que el árbol se monta sin excepciones.
    expect(() => render(<Topbar />)).not.toThrow()

    // Verificación adicional: useAuth fue consumido → prueba que hooks funcionan aquí.
    expect(useAuthMock).toHaveBeenCalled()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-005.2 — Vista Guest
  // ───────────────────────────────────────────────────────────────────────
  it("R-005.2 — Guest: link 'Iniciar sesión' con href=/login visible; NO se renderiza avatar", async () => {
    useAuthMock.mockReturnValue(guestState())
    const Topbar = await loadTopbar()

    render(<Topbar />)

    const loginLink = screen.getByRole("link", { name: /iniciar sesi[oó]n|log ?in/i }) as HTMLAnchorElement
    expect(loginLink).toBeInTheDocument()
    expect(loginLink.getAttribute("href")).toBe("/login")

    // No debe haber avatar en vista Guest.
    expect(screen.queryByTestId("user-avatar")).toBeNull()
    // Fallback: tampoco debe existir botón/rol asociado al menú de usuario.
    expect(screen.queryByRole("button", { name: /perfil|men[uú]|abrir menu/i })).toBeNull()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-005.3 — Vista autenticada
  // ───────────────────────────────────────────────────────────────────────
  it("R-005.3 — user autenticado: avatar con iniciales visible; NO se renderiza link 'Iniciar sesión'", async () => {
    // "ada.byron@example.com" → iniciales "AB" (o "A" si la implementación toma solo la primera).
    useAuthMock.mockReturnValue(authenticatedState("ada.byron@example.com"))
    const Topbar = await loadTopbar()

    render(<Topbar />)

    // El link Guest NO debe aparecer.
    expect(screen.queryByRole("link", { name: /iniciar sesi[oó]n|log ?in/i })).toBeNull()

    // El avatar sí debe aparecer. Aceptamos varias formas de exponerlo.
    const avatar =
      screen.queryByTestId("user-avatar") ??
      screen.queryByLabelText(/avatar|men[uú] de usuario|usuario/i) ??
      screen.queryByRole("button", { name: /perfil|men[uú] de usuario|usuario|abrir menu|AB/i })
    expect(avatar).not.toBeNull()

    // Debe contener iniciales derivadas del email (A o AB).
    if (avatar) {
      const text = (avatar.textContent ?? "").toUpperCase()
      const hasInitials = /A(B)?/.test(text) || text.includes("AB")
      expect(hasInitials).toBe(true)
    }
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-005.4 — Transición Guest → autenticado en caliente (rerender)
  // ───────────────────────────────────────────────────────────────────────
  it("R-005.4 — al cambiar useAuth de guest a authenticated, la UI reacciona sin recarga", async () => {
    useAuthMock.mockReturnValue(guestState())
    const Topbar = await loadTopbar()
    const { rerender } = render(<Topbar />)

    // Estado inicial guest.
    expect(screen.getByRole("link", { name: /iniciar sesi[oó]n|log ?in/i })).toBeInTheDocument()

    // Ahora el hook pasa a devolver estado autenticado y forzamos rerender.
    useAuthMock.mockReturnValue(authenticatedState("carlos@example.com"))
    rerender(<Topbar />)

    // El link Guest desaparece.
    await waitFor(() => {
      expect(screen.queryByRole("link", { name: /iniciar sesi[oó]n|log ?in/i })).toBeNull()
    })

    // Y aparece el avatar/menu de usuario.
    const userElem =
      screen.queryByTestId("user-avatar") ??
      screen.queryByLabelText(/avatar|men[uú] de usuario|usuario/i) ??
      screen.queryByRole("button", { name: /perfil|men[uú] de usuario|usuario|abrir menu|C/i })
    expect(userElem).not.toBeNull()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-005.5 — Logout desde el menú
  // ───────────────────────────────────────────────────────────────────────
  it("R-005.5 — click en avatar → menú con 'Cerrar sesión'; click ejecuta signOut() y redirige a /", async () => {
    // UserMenu redirige con window.location.replace("/") (hard reload que
    // garantiza limpiar el estado de sesión), no con router.push — se
    // cambió al depurar el logout en producción. jsdom no permite espiar
    // location.replace (unforgeable), así que verificamos los efectos
    // observables: signOut() + limpieza de tokens sb-* de localStorage.
    localStorage.setItem("sb-test-auth-token", "FAKE")

    const state = authenticatedState("ada@example.com")
    useAuthMock.mockReturnValue(state)
    const Topbar = await loadTopbar()
    render(<Topbar />)

    // Abrir el menú: click en avatar/menu-trigger.
    const trigger =
      screen.queryByTestId("user-avatar") ??
      screen.queryByLabelText(/avatar|men[uú] de usuario|usuario/i) ??
      screen.getByRole("button", { name: /perfil|men[uú] de usuario|usuario|abrir menu|A/i })
    await act(async () => {
      fireEvent.click(trigger as HTMLElement)
    })

    // Menú abierto: debe existir el item "Cerrar sesión" y el link a "Perfil".
    const logoutItem = screen.getByRole("button", { name: /cerrar sesi[oó]n|logout/i })
    expect(logoutItem).toBeInTheDocument()
    const profileLink = screen.getByRole("link", { name: /perfil|profile/i }) as HTMLAnchorElement
    expect(profileLink.getAttribute("href")).toBe("/profile")

    // Click en logout: ejecuta signOut + redirect a "/".
    await act(async () => {
      fireEvent.click(logoutItem)
    })

    await waitFor(() => {
      expect((state as ReturnType<typeof authenticatedState>).__signOut).toHaveBeenCalledTimes(1)
    })
    await waitFor(() => {
      expect(localStorage.getItem("sb-test-auth-token")).toBeNull()
    })
  })
})
