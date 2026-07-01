/**
 * Tests F-012 R-009 — Hook `useRequireAuth` (rutas protegidas)
 *
 * Spec: proyecto/docs/specs/auth-frontend.md — Escenario R-009 (sub-escenarios .2, .3, .4)
 * Target (NO existe aún → rojo válido por ausencia de lógica):
 *   - proyecto/src/frontend/lib/auth/useRequireAuth.ts
 *
 * El hook debe:
 *   - Si `useAuth().isLoading === true` → NO redirigir (esperar).
 *   - Si `isLoading === false && !user` → `router.push("/login?next=<pathname>")` (o replace).
 *   - Si `user` presente → NO redirigir.
 *   - El `next` se sanea con `sanitizeNextUrl` (debe empezar por "/" y no por "//").
 *
 * Convención: cada `it()` incluye el ID R-009.X para trazabilidad Spec ↔ test.
 */

import React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, render } from "@testing-library/react"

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
  pathname: "/profile",
}

vi.mock("next/navigation", () => {
  return {
    useRouter: () => ({
      push: (...args: unknown[]) => navMocks.push(...args),
      replace: (...args: unknown[]) => navMocks.replace(...args),
    }),
    useSearchParams: () => new URLSearchParams(""),
    usePathname: () => navMocks.pathname,
  }
})

vi.mock("@/lib/supabase", () => {
  return {
    supabase: {
      auth: {
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      },
    },
  }
})

// Helpers ─────────────────────────────────────────────────────────────────────
function authedState() {
  return {
    user: {
      id: "u1",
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
    signOut: vi.fn(),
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
    signOut: vi.fn(),
  }
}

function loadingState() {
  return { ...guestState(), isLoading: true }
}

async function loadHook() {
  const mod = await import("@/lib/auth/useRequireAuth")
  return (mod as { useRequireAuth?: unknown; default?: unknown }).useRequireAuth ?? mod.default
}

/**
 * Componente probe que ejerce el hook. El return del hook no es aserto —
 * lo importante son los efectos observables (router.push/replace).
 */
function makeProbe(hook: unknown) {
  return function Probe() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(hook as any)()
    return <div data-testid="probe">ok</div>
  }
}

// Ayuda: comprueba que se llamó a push/replace con un URL que:
//   - empieza por "/login"
//   - contiene "next="
//   - NO contiene "//evil" ni protocolos externos.
function assertRedirectToLogin(expectedPathFragment: string) {
  const calls = navMocks.push.mock.calls.concat(navMocks.replace.mock.calls)
  const target = calls.find(
    (c) => typeof c[0] === "string" && (c[0] as string).startsWith("/login") && (c[0] as string).includes("next=")
  )
  expect(target).toBeTruthy()
  const url = target![0] as string
  // El fragmento del path debe aparecer como parte del query encoded o crudo.
  expect(
    url.includes(expectedPathFragment) || url.includes(encodeURIComponent(expectedPathFragment))
  ).toBe(true)
  // Sanity anti-open-redirect: la URL emitida debe seguir siendo interna (empieza por "/").
  expect(url.startsWith("/")).toBe(true)
  expect(url.startsWith("//")).toBe(false)
}

describe("R-009 — useRequireAuth (hook de protección de rutas)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    useAuthMock.mockReset()
    navMocks.push.mockReset()
    navMocks.replace.mockReset()
    navMocks.pathname = "/profile"
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-009.2 — Guest en /profile → redirect a /login?next=/profile
  // ───────────────────────────────────────────────────────────────────────
  it("R-009.2 — Guest en /profile: useRequireAuth dispara push/replace a /login?next=/profile", async () => {
    useAuthMock.mockReturnValue(guestState())
    navMocks.pathname = "/profile"

    const hook = await loadHook()
    const Probe = makeProbe(hook)

    await act(async () => {
      render(<Probe />)
    })

    assertRedirectToLogin("/profile")
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-009.3 — Usuario autenticado en /profile: NO redirige
  // ───────────────────────────────────────────────────────────────────────
  it("R-009.3 — user autenticado: useRequireAuth NO redirige", async () => {
    useAuthMock.mockReturnValue(authedState())
    navMocks.pathname = "/profile"

    const hook = await loadHook()
    const Probe = makeProbe(hook)

    await act(async () => {
      render(<Probe />)
    })

    expect(navMocks.push).not.toHaveBeenCalled()
    expect(navMocks.replace).not.toHaveBeenCalled()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-009.4 — Al menos 2 rutas protegidas: /lab y /profile redirigen Guest
  // ───────────────────────────────────────────────────────────────────────
  it("R-009.4 — Guest en /lab también redirige a /login?next=/lab", async () => {
    useAuthMock.mockReturnValue(guestState())
    navMocks.pathname = "/lab"

    const hook = await loadHook()
    const Probe = makeProbe(hook)

    await act(async () => {
      render(<Probe />)
    })

    assertRedirectToLogin("/lab")
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-009.3 (parte 2) — isLoading=true: NO redirige todavía (evita flash R-009.3)
  // ───────────────────────────────────────────────────────────────────────
  it("R-009.3 — mientras isLoading=true, useRequireAuth NO redirige (evita flash de contenido protegido)", async () => {
    useAuthMock.mockReturnValue(loadingState())
    navMocks.pathname = "/profile"

    const hook = await loadHook()
    const Probe = makeProbe(hook)

    await act(async () => {
      render(<Probe />)
    })

    // No debe redirigir mientras la sesión aún se está resolviendo.
    expect(navMocks.push).not.toHaveBeenCalled()
    expect(navMocks.replace).not.toHaveBeenCalled()
  })
})
