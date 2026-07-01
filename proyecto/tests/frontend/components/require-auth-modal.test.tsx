/**
 * Tests F-012 R-009 — Componente RequireAuthModal (CTAs contextuales)
 *
 * Spec: proyecto/docs/specs/auth-frontend.md — Escenario R-009 (sub-escenarios .1, .5)
 * Target (NO existe aún → rojo válido por ausencia de lógica):
 *   - proyecto/src/frontend/components/auth/RequireAuthModal.tsx
 *
 * El modal debe:
 *   - Renderizar copy contextual según prop `context` ("save_portfolio", "export_pdf", etc.).
 *   - Mostrar un botón/link "Iniciar sesión" cuya URL sea `/login?next=<pathname>` sanitizado.
 *   - Respetar `isOpen=false` → no renderizar nada visible.
 *
 * Convención: cada `it()` incluye el ID R-009.X para trazabilidad.
 */

import React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"

// ─────────────────────────────────────────────────────────────────────────────
// Mocks
// ─────────────────────────────────────────────────────────────────────────────
const navMocks = {
  pathname: "/portfolio",
}

vi.mock("next/navigation", () => {
  return {
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
    useSearchParams: () => new URLSearchParams(""),
    usePathname: () => navMocks.pathname,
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

async function loadModal() {
  const mod = await import("@/components/auth/RequireAuthModal")
  return (mod as { RequireAuthModal?: unknown; default?: unknown }).RequireAuthModal ?? mod.default
}

describe("R-009 — RequireAuthModal (CTAs contextuales)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    navMocks.pathname = "/portfolio"
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-009.1 — Guest pulsa "Guardar cartera" → modal con link a /login?next=/portfolio
  // ───────────────────────────────────────────────────────────────────────
  it("R-009.1 — con isOpen=true y context='save_portfolio', el modal renderiza copy contextual y un link 'Iniciar sesión' con href=/login?next=/portfolio", async () => {
    navMocks.pathname = "/portfolio"
    const RequireAuthModal = (await loadModal()) as React.ComponentType<{
      isOpen: boolean
      context: string
      onClose?: () => void
    }>

    render(<RequireAuthModal isOpen={true} context="save_portfolio" onClose={() => undefined} />)

    // Copy contextual: menciona "guardar" o "cartera" (§2.4).
    expect(
      screen.getByText(/guardar|cartera|crea una cuenta|cuenta gratuita/i)
    ).toBeInTheDocument()

    // Link/botón "Iniciar sesión". Aceptamos link (preferido) o botón con name.
    const loginLink =
      (screen.queryByRole("link", { name: /iniciar sesi[oó]n|log ?in/i }) as HTMLAnchorElement | null) ??
      (screen.queryByRole("button", { name: /iniciar sesi[oó]n|log ?in/i }) as HTMLElement | null)
    expect(loginLink).not.toBeNull()

    // Si es link, su href apunta a /login?next=/portfolio (sanitizado).
    if (loginLink && loginLink.tagName === "A") {
      const href = (loginLink as HTMLAnchorElement).getAttribute("href") ?? ""
      expect(href).toMatch(/^\/login/)
      expect(href).toMatch(/next=/)
      expect(href.includes("/portfolio") || href.includes(encodeURIComponent("/portfolio"))).toBe(true)
    }
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-009.1 — isOpen=false → modal NO se renderiza (sin CTAs invisibles filtrados)
  // ───────────────────────────────────────────────────────────────────────
  it("R-009.1 — con isOpen=false el modal NO se muestra (no hay link 'Iniciar sesión' colgado en el DOM)", async () => {
    navMocks.pathname = "/portfolio"
    const RequireAuthModal = (await loadModal()) as React.ComponentType<{
      isOpen: boolean
      context: string
    }>

    render(<RequireAuthModal isOpen={false} context="save_portfolio" />)

    expect(screen.queryByRole("link", { name: /iniciar sesi[oó]n|log ?in/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /iniciar sesi[oó]n|log ?in/i })).toBeNull()
  })

  // ───────────────────────────────────────────────────────────────────────
  // R-009.5 — next= sanitizado: el modal inyecta /login?next=<pathname_actual> siempre empezando por "/"
  // ───────────────────────────────────────────────────────────────────────
  it("R-009.5 — el link 'Iniciar sesión' siempre inyecta ?next=/<pathname> (nunca protocol-relative //)", async () => {
    // Simulamos una ruta interna típica.
    navMocks.pathname = "/lab"
    const RequireAuthModal = (await loadModal()) as React.ComponentType<{
      isOpen: boolean
      context: string
    }>

    render(<RequireAuthModal isOpen={true} context="generic" />)

    const link = screen.getByRole("link", { name: /iniciar sesi[oó]n|log ?in/i }) as HTMLAnchorElement
    const href = link.getAttribute("href") ?? ""

    expect(href.startsWith("/login")).toBe(true)
    // El fragmento next debe contener el pathname actual (crudo o codificado) empezando por "/".
    expect(href).toMatch(/next=%2F|next=\//)
    // No debe aparecer nunca "//<algo>" ni URL externa.
    expect(href.includes("//")).toBe(false)
    expect(href.includes("http")).toBe(false)
    // El pathname actual (/lab) debe estar reflejado en el next.
    expect(href.includes("/lab") || href.includes(encodeURIComponent("/lab"))).toBe(true)
  })
})
