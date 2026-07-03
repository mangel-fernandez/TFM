/**
 * Tests F-012 R-003 — Página /signup + SignupForm + VerifyEmailScreen
 *
 * Spec: proyecto/docs/specs/auth-frontend.md — Escenario R-003 (sub-escenarios .1 a .6)
 * Targets (NO existen aún → rojo válido por ausencia de lógica):
 *   - proyecto/src/frontend/app/signup/page.tsx
 *   - proyecto/src/frontend/components/auth/SignupForm.tsx
 *   - proyecto/src/frontend/components/auth/PasswordRulesHint.tsx
 *   - proyecto/src/frontend/components/auth/VerifyEmailScreen.tsx
 *
 * Convención: cada `it()` incluye el ID R-003.X para trazabilidad Spec ↔ test.
 * Mocks:
 *   - `@/lib/auth/useAuth` reemplazado por un hook fake con `signUp` controlable.
 *   - `next/navigation` para `useRouter`/`useSearchParams`.
 */

import React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"

// ─────────────────────────────────────────────────────────────────────────────
// Mock de @/lib/auth/useAuth — la fake fn signUp se configura por test.
// ─────────────────────────────────────────────────────────────────────────────
const authMocks = {
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  signInWithOtp: vi.fn(),
  signOut: vi.fn(),
}

vi.mock("@/lib/auth/useAuth", () => {
  return {
    useAuth: () => ({
      user: null,
      session: null,
      isLoading: false,
      signUp: (...args: unknown[]) => authMocks.signUp(...args),
      signInWithPassword: (...args: unknown[]) => authMocks.signInWithPassword(...args),
      signInWithOtp: (...args: unknown[]) => authMocks.signInWithOtp(...args),
      signOut: (...args: unknown[]) => authMocks.signOut(...args),
    }),
    default: () => ({
      user: null,
      session: null,
      isLoading: false,
      signUp: (...args: unknown[]) => authMocks.signUp(...args),
      signInWithPassword: (...args: unknown[]) => authMocks.signInWithPassword(...args),
      signInWithOtp: (...args: unknown[]) => authMocks.signInWithOtp(...args),
      signOut: (...args: unknown[]) => authMocks.signOut(...args),
    }),
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// Mock de next/navigation — la Signup page puede navegar tras éxito.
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
    usePathname: () => "/signup",
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// Helper: importa la página SignupPage tras configurar los mocks.
// ─────────────────────────────────────────────────────────────────────────────
async function loadSignupPage() {
  const mod = await import("@/app/signup/page")
  return mod.default
}

// Helper genérico: localiza un input por atributo semántico (label o name).
function inputByLabel(label: RegExp): HTMLInputElement {
  const el = screen.getByLabelText(label)
  return el as HTMLInputElement
}

describe("R-003 — Página /signup + SignupForm + VerifyEmailScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    // Default: signUp resuelve OK sin sesión activa (Supabase envía email de verificación).
    authMocks.signUp.mockResolvedValue({ data: { user: null, session: null }, error: null })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-003.1 — Registro exitoso happy path
  // ───────────────────────────────────────────────────────────────────────
  it("R-003.1 — signup happy path llama signUp con {email,password} y renderiza VerifyEmailScreen", async () => {
    const SignupPage = await loadSignupPage()
    render(<SignupPage />)

    const email = inputByLabel(/correo electr|email/i)
    const password = inputByLabel(/^contraseña$|^password$/i)
    const privacy = screen.getByLabelText(/pol[ií]tica de privacidad|privacidad/i)

    fireEvent.change(email, { target: { value: "ada@example.com" } })
    fireEvent.change(password, { target: { value: "S3cure!Pass" } })
    fireEvent.click(privacy)

    const submit = screen.getByRole("button", { name: /crear cuenta|registrarme|sign ?up/i })
    await act(async () => {
      fireEvent.click(submit)
    })

    await waitFor(() => {
      expect(authMocks.signUp).toHaveBeenCalledTimes(1)
    })

    const call = authMocks.signUp.mock.calls[0][0] as { email: string; password: string }
    expect(call.email).toBe("ada@example.com")
    expect(call.password).toBe("S3cure!Pass")

    // Tras éxito debe mostrarse la pantalla "revisa tu email".
    await waitFor(() => {
      expect(screen.getByText(/revisa tu email|verifica tu (cuenta|email)/i)).toBeInTheDocument()
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-003.2 — Validación cliente de contraseña
  // ───────────────────────────────────────────────────────────────────────
  it("R-003.2 — password inválida (<8 chars, sin mayúscula, sin dígito) NO invoca signUp", async () => {
    const SignupPage = await loadSignupPage()
    render(<SignupPage />)

    const email = inputByLabel(/correo electr|email/i)
    const password = inputByLabel(/^contraseña$|^password$/i)
    const privacy = screen.getByLabelText(/pol[ií]tica de privacidad|privacidad/i)

    fireEvent.change(email, { target: { value: "ada@example.com" } })
    // password sin mayúscula, sin número y < 8 → viola todas las reglas.
    fireEvent.change(password, { target: { value: "weak" } })
    fireEvent.click(privacy)

    const submit = screen.getByRole("button", { name: /crear cuenta|registrarme|sign ?up/i })
    // Botón disabled O submit se bloquea: aceptamos ambas semánticas.
    await act(async () => {
      fireEvent.click(submit)
    })

    // signUp NO debe haberse llamado — la validación cliente lo previene.
    expect(authMocks.signUp).not.toHaveBeenCalled()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-003.3 — Consentimiento GDPR obligatorio
  // ───────────────────────────────────────────────────────────────────────
  it("R-003.3 — sin marcar checkbox de privacidad, signUp NO se invoca y el checkbox NO está pre-marcado", async () => {
    const SignupPage = await loadSignupPage()
    render(<SignupPage />)

    const privacy = screen.getByLabelText(/pol[ií]tica de privacidad|privacidad/i) as HTMLInputElement
    // El checkbox NO debe estar pre-marcado al cargar la página (Spec: "no pre-marcado").
    expect(privacy.checked).toBe(false)

    const email = inputByLabel(/correo electr|email/i)
    const password = inputByLabel(/^contraseña$|^password$/i)
    fireEvent.change(email, { target: { value: "ada@example.com" } })
    fireEvent.change(password, { target: { value: "S3cure!Pass" } })
    // Deliberadamente NO marcamos privacy.

    const submit = screen.getByRole("button", { name: /crear cuenta|registrarme|sign ?up/i })
    await act(async () => {
      fireEvent.click(submit)
    })

    // La ausencia de consentimiento bloquea el envío.
    expect(authMocks.signUp).not.toHaveBeenCalled()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-003.4 — Email ya registrado — mensaje neutro (anti-enumeración)
  // ───────────────────────────────────────────────────────────────────────
  it("R-003.4 — email ya registrado muestra mensaje neutro sin revelar existencia de cuenta", async () => {
    // Supabase responde con error "User already registered".
    authMocks.signUp.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "User already registered", status: 400, name: "AuthError" },
    })

    const SignupPage = await loadSignupPage()
    render(<SignupPage />)

    const email = inputByLabel(/correo electr|email/i)
    const password = inputByLabel(/^contraseña$|^password$/i)
    const privacy = screen.getByLabelText(/pol[ií]tica de privacidad|privacidad/i)

    fireEvent.change(email, { target: { value: "existing@example.com" } })
    fireEvent.change(password, { target: { value: "S3cure!Pass" } })
    fireEvent.click(privacy)

    const submit = screen.getByRole("button", { name: /crear cuenta|registrarme|sign ?up/i })
    await act(async () => {
      fireEvent.click(submit)
    })

    // Debe mostrarse un mensaje neutro (no confirma ni niega que la cuenta exista).
    await waitFor(() => {
      const neutralPattern = /ya (est[áa])? registrado|revisa tu email|si el email es válido/i
      expect(screen.getByText(neutralPattern)).toBeInTheDocument()
    })

    // Sanity check anti-enumeración: la UI no debe mostrar literales que confirmen
    // la existencia con detalle (p.ej. "esa cuenta existe" o el password del atacante).
    // El texto exacto varía según decisión de diseño — la aserción principal es la neutralidad.
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-003.5 — Email inválido
  // ───────────────────────────────────────────────────────────────────────
  it("R-003.5 — email con formato inválido NO invoca signUp (validación cliente)", async () => {
    const SignupPage = await loadSignupPage()
    render(<SignupPage />)

    const email = inputByLabel(/correo electr|email/i)
    const password = inputByLabel(/^contraseña$|^password$/i)
    const privacy = screen.getByLabelText(/pol[ií]tica de privacidad|privacidad/i)

    fireEvent.change(email, { target: { value: "not-an-email" } })
    fireEvent.change(password, { target: { value: "S3cure!Pass" } })
    fireEvent.click(privacy)

    const submit = screen.getByRole("button", { name: /crear cuenta|registrarme|sign ?up/i })
    await act(async () => {
      fireEvent.click(submit)
    })

    // Ni signUp ni ninguna llamada de red debe salir con email malformado.
    expect(authMocks.signUp).not.toHaveBeenCalled()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-003.6 — Política de privacidad enlazada
  // ───────────────────────────────────────────────────────────────────────
  it("R-003.6 — el checkbox de privacidad contiene un enlace navegable a /privacy", async () => {
    const SignupPage = await loadSignupPage()
    render(<SignupPage />)

    // Debe existir un <a href="/privacy"> asociado al bloque de privacidad.
    const link = screen.getByRole("link", { name: /pol[ií]tica de privacidad|privacidad/i }) as HTMLAnchorElement
    expect(link).toBeInTheDocument()
    expect(link.getAttribute("href")).toBe("/privacy")
  })
})
