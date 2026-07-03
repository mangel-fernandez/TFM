/**
 * Tests F-012 R-004 — Página /login + LoginCard + LoginForm + MagicLinkForm
 *
 * Spec: proyecto/docs/specs/auth-frontend.md — Escenario R-004 (sub-escenarios .1 a .7)
 * Targets (NO existen aún → rojo válido por ausencia de lógica):
 *   - proyecto/src/frontend/app/login/page.tsx
 *   - proyecto/src/frontend/components/auth/LoginCard.tsx
 *   - proyecto/src/frontend/components/auth/LoginForm.tsx
 *   - proyecto/src/frontend/components/auth/MagicLinkForm.tsx
 *
 * Convención: cada `it()` incluye el ID R-004.X para trazabilidad Spec ↔ test.
 * Mocks:
 *   - `@/lib/auth/useAuth` — signInWithPassword y signInWithOtp controlables.
 *   - `next/navigation` — useRouter().push observable + useSearchParams reconfigurable por test.
 */

import React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"

// ─────────────────────────────────────────────────────────────────────────────
// Mocks del hook de auth.
// ─────────────────────────────────────────────────────────────────────────────
const authMocks = {
  signInWithPassword: vi.fn(),
  signInWithOtp: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
}

vi.mock("@/lib/auth/useAuth", () => {
  const impl = () => ({
    user: null,
    session: null,
    isLoading: false,
    signInWithPassword: (...args: unknown[]) => authMocks.signInWithPassword(...args),
    signInWithOtp: (...args: unknown[]) => authMocks.signInWithOtp(...args),
    signUp: (...args: unknown[]) => authMocks.signUp(...args),
    signOut: (...args: unknown[]) => authMocks.signOut(...args),
  })
  return { useAuth: impl, default: impl }
})

// ─────────────────────────────────────────────────────────────────────────────
// Mock de next/navigation — `useSearchParams` se reconfigura por test para
// alimentar el parámetro `?next=` en R-004.5.
// ─────────────────────────────────────────────────────────────────────────────
const navMocks = {
  push: vi.fn(),
  replace: vi.fn(),
  searchParamsValue: "",
}

vi.mock("next/navigation", () => {
  return {
    useRouter: () => ({
      push: (...args: unknown[]) => navMocks.push(...args),
      replace: (...args: unknown[]) => navMocks.replace(...args),
    }),
    useSearchParams: () => new URLSearchParams(navMocks.searchParamsValue),
    usePathname: () => "/login",
  }
})

async function loadLoginPage() {
  const mod = await import("@/app/login/page")
  return mod.default
}

// El rediseño Stitch (2026-07-02) renombró el label "Email" → "Correo electrónico";
// el matcher acepta ambos para no acoplarse al copy exacto.
function inputByLabel(label: RegExp): HTMLInputElement {
  return screen.getByLabelText(label) as HTMLInputElement
}

async function switchToMagicTab() {
  // Selectores tolerantes a variantes de copy y a tab/button.
  const magic = screen.getByRole("tab", { name: /magic|enlace/i })
  await act(async () => {
    fireEvent.click(magic)
  })
}

describe("R-004 — Página /login + LoginCard + LoginForm + MagicLinkForm", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    navMocks.searchParamsValue = ""
    // Defaults optimistas para happy paths.
    authMocks.signInWithPassword.mockResolvedValue({
      data: { user: { email: "ada@example.com" }, session: { access_token: "TOKEN_X" } },
      error: null,
    })
    authMocks.signInWithOtp.mockResolvedValue({ data: {}, error: null })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-004.1 — Login email+password happy path
  // ───────────────────────────────────────────────────────────────────────
  it("R-004.1 — password happy path llama signInWithPassword y redirige a /", async () => {
    const LoginPage = await loadLoginPage()
    render(<LoginPage />)

    const email = inputByLabel(/correo electr|email/i)
    const password = inputByLabel(/^contraseña$|^password$/i)
    fireEvent.change(email, { target: { value: "ada@example.com" } })
    fireEvent.change(password, { target: { value: "S3cure!Pass" } })

    const submit = screen.getByRole("button", { name: /iniciar sesi[oó]n|log ?in|entrar/i })
    await act(async () => {
      fireEvent.click(submit)
    })

    await waitFor(() => {
      expect(authMocks.signInWithPassword).toHaveBeenCalledTimes(1)
    })
    const call = authMocks.signInWithPassword.mock.calls[0][0] as { email: string; password: string }
    expect(call.email).toBe("ada@example.com")
    expect(call.password).toBe("S3cure!Pass")

    // Redirección post-login: sin `?next=`, va a "/".
    await waitFor(() => {
      const pushed = navMocks.push.mock.calls.concat(navMocks.replace.mock.calls)
      expect(pushed.some((c) => c[0] === "/")).toBe(true)
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-004.2 — Magic link happy path
  // DISCREPANCIA (2026-07-04): el rediseño Stitch de LoginCard eliminó la
  // pestaña de magic link (ahora ofrece password + recuperar contraseña).
  // MagicLinkForm.tsx existe pero no está montado. Pendiente decisión humana:
  // restaurar magic link en la UI o retirar R-004.2/.6 de la spec
  // auth-frontend.md. Ver .harness/memory/decisions-log.md 2026-07-04.
  // ───────────────────────────────────────────────────────────────────────
  it.skip("R-004.2 — magic link happy path llama signInWithOtp({email}) y muestra confirmación", async () => {
    const LoginPage = await loadLoginPage()
    render(<LoginPage />)

    await switchToMagicTab()

    const email = inputByLabel(/correo electr|email/i)
    fireEvent.change(email, { target: { value: "ada@example.com" } })

    const submit = screen.getByRole("button", { name: /enviar|env[íi]ame|magic|enlace/i })
    await act(async () => {
      fireEvent.click(submit)
    })

    await waitFor(() => {
      expect(authMocks.signInWithOtp).toHaveBeenCalledTimes(1)
    })
    const call = authMocks.signInWithOtp.mock.calls[0][0] as { email: string }
    expect(call.email).toBe("ada@example.com")

    await waitFor(() => {
      expect(screen.getByText(/revisa tu email/i)).toBeInTheDocument()
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-004.3 — Credenciales inválidas
  // ───────────────────────────────────────────────────────────────────────
  it("R-004.3 — credenciales inválidas muestra mensaje neutro sin distinguir cuál falló", async () => {
    authMocks.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "Invalid login credentials", status: 400, name: "AuthError" },
    })

    const LoginPage = await loadLoginPage()
    render(<LoginPage />)

    fireEvent.change(inputByLabel(/correo electr|email/i), { target: { value: "ada@example.com" } })
    fireEvent.change(inputByLabel(/^contraseña$|^password$/i), { target: { value: "wrong" } })

    const submit = screen.getByRole("button", { name: /iniciar sesi[oó]n|log ?in|entrar/i })
    await act(async () => {
      fireEvent.click(submit)
    })

    // Mensaje neutro: menciona email O contraseña conjuntamente (no distingue cuál).
    await waitFor(() => {
      expect(screen.getByText(/email o contrase[ñn]a incorrectos|credenciales incorrectas/i)).toBeInTheDocument()
    })

    // Debe NO redirigir tras fallo.
    expect(navMocks.push).not.toHaveBeenCalled()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-004.4 — Email no verificado
  // ───────────────────────────────────────────────────────────────────────
  it("R-004.4 — email_not_confirmed muestra mensaje específico de verificación", async () => {
    authMocks.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: {
        message: "Email not confirmed",
        code: "email_not_confirmed",
        status: 400,
        name: "AuthError",
      },
    })

    const LoginPage = await loadLoginPage()
    render(<LoginPage />)

    fireEvent.change(inputByLabel(/correo electr|email/i), { target: { value: "unverified@example.com" } })
    fireEvent.change(inputByLabel(/^contraseña$|^password$/i), { target: { value: "S3cure!Pass" } })

    const submit = screen.getByRole("button", { name: /iniciar sesi[oó]n|log ?in|entrar/i })
    await act(async () => {
      fireEvent.click(submit)
    })

    await waitFor(() => {
      expect(screen.getByText(/confirma tu email|verifica tu email/i)).toBeInTheDocument()
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-004.5 — Redirección al destino interrumpido + sanitización open-redirect
  // ───────────────────────────────────────────────────────────────────────
  it("R-004.5 — con ?next=/portfolio redirige a /portfolio; con ?next=https://evil.com o //evil redirige a /", async () => {
    // ── Caso A: ?next=/portfolio (ruta interna válida) ─────────────────────
    navMocks.searchParamsValue = "next=%2Fportfolio"

    const LoginPage = await loadLoginPage()
    const { unmount } = render(<LoginPage />)

    fireEvent.change(inputByLabel(/correo electr|email/i), { target: { value: "ada@example.com" } })
    fireEvent.change(inputByLabel(/^contraseña$|^password$/i), { target: { value: "S3cure!Pass" } })
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /iniciar sesi[oó]n|log ?in|entrar/i }))
    })

    await waitFor(() => {
      const pushed = navMocks.push.mock.calls.concat(navMocks.replace.mock.calls)
      expect(pushed.some((c) => c[0] === "/portfolio")).toBe(true)
    })

    unmount()

    // ── Caso B: ?next=//evil.com (open-redirect) → debe caer a "/" ─────────
    vi.clearAllMocks()
    vi.resetModules()
    authMocks.signInWithPassword.mockResolvedValue({
      data: { user: { email: "ada@example.com" }, session: { access_token: "TOKEN_X" } },
      error: null,
    })
    navMocks.searchParamsValue = "next=%2F%2Fevil.com"

    const LoginPage2 = await loadLoginPage()
    render(<LoginPage2 />)

    fireEvent.change(inputByLabel(/correo electr|email/i), { target: { value: "ada@example.com" } })
    fireEvent.change(inputByLabel(/^contraseña$|^password$/i), { target: { value: "S3cure!Pass" } })
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /iniciar sesi[oó]n|log ?in|entrar/i }))
    })

    await waitFor(() => {
      const pushed = navMocks.push.mock.calls.concat(navMocks.replace.mock.calls)
      // Debe redirigir a "/" o cualquier ruta interna segura, NUNCA a //evil.com o su dominio.
      expect(pushed.some((c) => typeof c[0] === "string" && (c[0] as string).startsWith("/") && !(c[0] as string).startsWith("//"))).toBe(true)
      expect(pushed.every((c) => !String(c[0]).includes("evil.com"))).toBe(true)
    })
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-004.6 — Magic link de cuenta inexistente — mensaje neutro
  // DISCREPANCIA (2026-07-04): skip por el mismo motivo que R-004.2 (la UI
  // actual no expone magic link). Ver nota en R-004.2.
  // ───────────────────────────────────────────────────────────────────────
  it.skip("R-004.6 — magic link a cuenta inexistente muestra el mismo mensaje neutro (no enumera)", async () => {
    // La SDK trata cuentas inexistentes como "no error" para no enumerar.
    authMocks.signInWithOtp.mockResolvedValue({ data: {}, error: null })

    const LoginPage = await loadLoginPage()
    render(<LoginPage />)

    await switchToMagicTab()

    fireEvent.change(inputByLabel(/correo electr|email/i), { target: { value: "ghost@example.com" } })
    const submit = screen.getByRole("button", { name: /enviar|env[íi]ame|magic|enlace/i })
    await act(async () => {
      fireEvent.click(submit)
    })

    // Copy idéntico al happy path (R-004.2). No debe aparecer nada que revele "no existe".
    await waitFor(() => {
      expect(screen.getByText(/revisa tu email/i)).toBeInTheDocument()
    })
    expect(screen.queryByText(/no existe|no está registrado/i)).toBeNull()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-004.7 — Error de red durante el login
  // ───────────────────────────────────────────────────────────────────────
  it("R-004.7 — excepción de red durante login muestra mensaje de conexión y el form NO queda congelado", async () => {
    authMocks.signInWithPassword.mockRejectedValue(new TypeError("Failed to fetch"))

    const LoginPage = await loadLoginPage()
    render(<LoginPage />)

    fireEvent.change(inputByLabel(/correo electr|email/i), { target: { value: "ada@example.com" } })
    fireEvent.change(inputByLabel(/^contraseña$|^password$/i), { target: { value: "S3cure!Pass" } })

    const submit = screen.getByRole("button", { name: /iniciar sesi[oó]n|log ?in|entrar/i }) as HTMLButtonElement
    await act(async () => {
      fireEvent.click(submit)
    })

    await waitFor(() => {
      expect(screen.getByText(/no se pudo conectar|error de conexi[oó]n|int[eé]ntalo de nuevo/i)).toBeInTheDocument()
    })

    // El botón vuelve a estar disponible (no queda disabled permanentemente).
    expect(submit.disabled).toBe(false)
  })
})
