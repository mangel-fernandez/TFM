/**
 * Tests F-012 R-002 — Hook/Contexto de sesión (AuthProvider + useAuth)
 *
 * Spec: proyecto/docs/specs/auth-frontend.md — Escenario R-002 (sub-escenarios .1 a .5)
 * Targets (NO existen aún → rojo válido por ausencia de lógica):
 *   - proyecto/src/frontend/lib/auth/AuthProvider.tsx
 *   - proyecto/src/frontend/lib/auth/useAuth.ts
 *
 * Convención: cada `it()` referencia el ID R-002.X para trazabilidad bidireccional Spec ↔ test.
 * Mocks: `@/lib/supabase` se reemplaza por un cliente fake con `auth.{getSession, signInWithPassword,
 * signUp, signInWithOtp, signOut, onAuthStateChange}` configurables vía `vi.fn()`.
 */

import React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, render, renderHook, screen, waitFor } from "@testing-library/react"

// ─────────────────────────────────────────────────────────────────────────────
// Mock de @/lib/supabase — se hoistea por vi.mock antes de cualquier import.
// Las fn() se exponen vía `getMocks()` para configurarlas test a test.
// ─────────────────────────────────────────────────────────────────────────────
const mocks = {
  getSession: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signInWithOtp: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChange: vi.fn(),
  unsubscribe: vi.fn(),
}

vi.mock("@/lib/supabase", () => {
  return {
    supabase: {
      auth: {
        getSession: (...args: unknown[]) => mocks.getSession(...args),
        signInWithPassword: (...args: unknown[]) => mocks.signInWithPassword(...args),
        signUp: (...args: unknown[]) => mocks.signUp(...args),
        signInWithOtp: (...args: unknown[]) => mocks.signInWithOtp(...args),
        signOut: (...args: unknown[]) => mocks.signOut(...args),
        onAuthStateChange: (...args: unknown[]) => mocks.onAuthStateChange(...args),
      },
    },
  }
})

// Helpers de carga perezosa: importamos el target después de configurar los mocks
// para que cada test parta del módulo "fresco" si lo necesita.
async function loadAuthModules() {
  const provider = await import("@/lib/auth/AuthProvider")
  const hook = await import("@/lib/auth/useAuth")
  return {
    AuthProvider: provider.AuthProvider ?? provider.default,
    useAuth: hook.useAuth ?? hook.default,
  }
}

function makeFakeSession(email: string, accessToken = "TOKEN_X") {
  return {
    access_token: accessToken,
    refresh_token: "REFRESH",
    expires_in: 3600,
    token_type: "bearer",
    user: {
      id: "00000000-0000-0000-0000-000000000001",
      email,
      app_metadata: {},
      user_metadata: {},
      aud: "authenticated",
      created_at: new Date().toISOString(),
    },
  }
}

describe("R-002 — Hook/contexto de sesión (lib/auth/AuthProvider + useAuth)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    // Default: sin sesión + suscripción cancelable.
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null })
    mocks.onAuthStateChange.mockImplementation(() => ({
      data: { subscription: { unsubscribe: mocks.unsubscribe } },
    }))
    mocks.signOut.mockResolvedValue({ error: null })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-002.1 — Estado inicial sin sesión
  // ───────────────────────────────────────────────────────────────────────
  describe("R-002.1 — Estado inicial sin sesión", () => {
    it("R-002.1 al montar AuthProvider, getSession resuelve null → user/session null e isLoading pasa a false", async () => {
      const { AuthProvider, useAuth } = await loadAuthModules()

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AuthProvider>{children}</AuthProvider>
      )
      const { result } = renderHook(() => useAuth(), { wrapper })

      // Tras la resolución asíncrona de getSession, isLoading debe ser false y user/session null.
      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })
      expect(result.current.user).toBeNull()
      expect(result.current.session).toBeNull()
      expect(mocks.getSession).toHaveBeenCalledTimes(1)
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-002.2 — Login refleja sesión inmediatamente
  // ───────────────────────────────────────────────────────────────────────
  describe("R-002.2 — Login refleja sesión inmediatamente", () => {
    it("R-002.2 tras signInWithPassword OK, el contexto expone user.email del nuevo usuario sin recargar", async () => {
      const email = "ada@example.com"
      const newSession = makeFakeSession(email)

      // Simulamos el evento que la SDK emite tras login OK: invocamos el callback
      // registrado en onAuthStateChange con SIGNED_IN + la nueva session.
      let stateChangeCallback: ((event: string, session: unknown) => void) | null = null
      mocks.onAuthStateChange.mockImplementation((cb: (event: string, session: unknown) => void) => {
        stateChangeCallback = cb
        return { data: { subscription: { unsubscribe: mocks.unsubscribe } } }
      })
      mocks.signInWithPassword.mockImplementation(async () => {
        // La SDK dispara onAuthStateChange como side-effect del login OK.
        stateChangeCallback?.("SIGNED_IN", newSession)
        return { data: { session: newSession, user: newSession.user }, error: null }
      })

      const { AuthProvider, useAuth } = await loadAuthModules()
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AuthProvider>{children}</AuthProvider>
      )
      const { result } = renderHook(() => useAuth(), { wrapper })

      await waitFor(() => expect(result.current.isLoading).toBe(false))

      await act(async () => {
        await result.current.signInWithPassword({ email, password: "S3cure!Pass" })
      })

      expect(result.current.user?.email).toBe(email)
      expect(result.current.session?.access_token).toBe("TOKEN_X")
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-002.3 — Logout limpia sesión globalmente
  // ───────────────────────────────────────────────────────────────────────
  describe("R-002.3 — Logout limpia sesión globalmente", () => {
    it("R-002.3 tras signOut, todos los consumidores de useAuth reciben user=null sincronizadamente", async () => {
      const email = "logout@example.com"
      const initialSession = makeFakeSession(email)
      mocks.getSession.mockResolvedValue({ data: { session: initialSession }, error: null })

      let stateChangeCallback: ((event: string, session: unknown) => void) | null = null
      mocks.onAuthStateChange.mockImplementation((cb: (event: string, session: unknown) => void) => {
        stateChangeCallback = cb
        return { data: { subscription: { unsubscribe: mocks.unsubscribe } } }
      })
      mocks.signOut.mockImplementation(async () => {
        stateChangeCallback?.("SIGNED_OUT", null)
        return { error: null }
      })

      const { AuthProvider, useAuth } = await loadAuthModules()

      // Componentes probe distintos que consumen el mismo contexto.
      const ProbeA = () => {
        const auth = useAuth()
        return <div data-testid="probe-a">{auth.user?.email ?? "GUEST"}</div>
      }
      const ProbeB = () => {
        const auth = useAuth()
        return <div data-testid="probe-b">{auth.user?.email ?? "GUEST"}</div>
      }
      const Controller = () => {
        const auth = useAuth()
        return (
          <button type="button" data-testid="logout-btn" onClick={() => auth.signOut()}>
            logout
          </button>
        )
      }

      render(
        <AuthProvider>
          <ProbeA />
          <ProbeB />
          <Controller />
        </AuthProvider>,
      )

      await waitFor(() => {
        expect(screen.getByTestId("probe-a").textContent).toBe(email)
        expect(screen.getByTestId("probe-b").textContent).toBe(email)
      })

      await act(async () => {
        screen.getByTestId("logout-btn").click()
      })

      await waitFor(() => {
        expect(screen.getByTestId("probe-a").textContent).toBe("GUEST")
        expect(screen.getByTestId("probe-b").textContent).toBe("GUEST")
      })

      expect(mocks.signOut).toHaveBeenCalledTimes(1)
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-002.4 — Suscripción a onAuthStateChange se limpia al desmontar
  // ───────────────────────────────────────────────────────────────────────
  describe("R-002.4 — Cleanup de suscripción al desmontar", () => {
    it("R-002.4 al desmontar AuthProvider, se invoca el unsubscribe devuelto por onAuthStateChange", async () => {
      const { AuthProvider } = await loadAuthModules()

      const { unmount } = render(
        <AuthProvider>
          <div data-testid="child" />
        </AuthProvider>,
      )

      // Esperamos a que el efecto de suscripción se haya montado.
      await waitFor(() => {
        expect(mocks.onAuthStateChange).toHaveBeenCalledTimes(1)
      })

      expect(mocks.unsubscribe).not.toHaveBeenCalled()

      unmount()

      expect(mocks.unsubscribe).toHaveBeenCalledTimes(1)
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-002.5 — Errores de auth se propagan al llamador
  // ───────────────────────────────────────────────────────────────────────
  describe("R-002.5 — Errores de auth se propagan", () => {
    it("R-002.5 signInWithPassword con credenciales inválidas devuelve { error } y NO crea user fantasma en el contexto", async () => {
      const errorPayload = { message: "Invalid login credentials", status: 400, name: "AuthError" }
      mocks.signInWithPassword.mockResolvedValue({ data: { session: null, user: null }, error: errorPayload })

      const { AuthProvider, useAuth } = await loadAuthModules()
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AuthProvider>{children}</AuthProvider>
      )
      const { result } = renderHook(() => useAuth(), { wrapper })

      await waitFor(() => expect(result.current.isLoading).toBe(false))

      let outcome: { error: unknown } | undefined
      await act(async () => {
        outcome = await result.current.signInWithPassword({ email: "bad@example.com", password: "wrong" })
      })

      // La promesa devuelve un objeto con error explícito (no lanza por defecto).
      expect(outcome).toBeDefined()
      expect(outcome?.error).toBeTruthy()

      // El contexto NO debe haber creado un user fantasma tras un login fallido.
      expect(result.current.user).toBeNull()
      expect(result.current.session).toBeNull()
    })
  })
})
