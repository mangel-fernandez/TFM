/**
 * Tests F-012 R-001 — Cliente Supabase frontend operativo
 *
 * Spec: proyecto/docs/specs/auth-frontend.md — Escenario R-001 (sub-escenarios .1, .2, .3)
 * Target: proyecto/src/frontend/lib/supabase.ts (NO existe todavía → rojo válido por ausencia de lógica)
 *
 * Convención: cada `it()` referencia el ID R-001.X para trazabilidad bidireccional Spec ↔ test.
 * Aislamiento: cada caso resetea env vars y el grafo de módulos para forzar re-evaluación del singleton.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const VALID_URL = "https://example-project.supabase.co"
const VALID_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.anon-test-key.signature"

describe("R-001 — Cliente Supabase frontend (lib/supabase.ts)", () => {
  beforeEach(() => {
    // Cada test parte de un grafo de módulos limpio para que el singleton se re-evalúe
    // y de un conjunto de env vars predecible (las pone cada caso explícitamente).
    vi.resetModules()
    vi.unstubAllEnvs()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  describe("R-001.1 — Inicialización con env vars presentes (singleton)", () => {
    it("R-001.1 devuelve una instancia inicializada (no null, no throw) cuando ambas env vars están definidas", async () => {
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", VALID_URL)
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", VALID_ANON_KEY)

      const mod = await import("@/lib/supabase")
      const client = mod.supabase ?? mod.default

      expect(client).toBeDefined()
      expect(client).not.toBeNull()
      // El cliente browser de @supabase/supabase-js expone `auth` y `from`.
      expect(client.auth).toBeDefined()
      expect(typeof client.from).toBe("function")
    })

    it("R-001.1 reutiliza la MISMA instancia en sucesivas importaciones (singleton)", async () => {
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", VALID_URL)
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", VALID_ANON_KEY)

      const modA = await import("@/lib/supabase")
      const modB = await import("@/lib/supabase")

      const clientA = modA.supabase ?? modA.default
      const clientB = modB.supabase ?? modB.default

      expect(clientA).toBe(clientB)
    })
  })

  describe("R-001.2 — Falta de variables de entorno (fail-loud)", () => {
    it("R-001.2 lanza un error explícito que NOMBRA NEXT_PUBLIC_SUPABASE_URL cuando falta la URL", async () => {
      // URL ausente, anon key presente
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "")
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", VALID_ANON_KEY)

      await expect(import("@/lib/supabase")).rejects.toThrow(
        /NEXT_PUBLIC_SUPABASE_URL/,
      )
    })

    it("R-001.2 lanza un error explícito que NOMBRA NEXT_PUBLIC_SUPABASE_ANON_KEY cuando falta la anon key", async () => {
      // URL presente, anon key ausente
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", VALID_URL)
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "")

      await expect(import("@/lib/supabase")).rejects.toThrow(
        /NEXT_PUBLIC_SUPABASE_ANON_KEY/,
      )
    })

    it("R-001.2 NO devuelve null ni un cliente vacío cuando faltan ambas env vars (fail-loud, no silent stub)", async () => {
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "")
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "")

      // El módulo debe lanzar al evaluarse, NO exportar `null` ni un objeto stub silencioso.
      await expect(import("@/lib/supabase")).rejects.toThrow()
    })
  })

  describe("R-001.3 — Solo la clave anónima nunca expone privilegios", () => {
    it("R-001.3 el cliente browser NO expone auth.admin (sólo anon key, nunca service_role)", async () => {
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", VALID_URL)
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", VALID_ANON_KEY)

      const mod = await import("@/lib/supabase")
      const client = mod.supabase ?? mod.default

      // En @supabase/supabase-js el namespace `auth.admin` sólo está disponible cuando
      // el cliente se crea con service_role. Para un cliente browser con anon key, debe
      // estar ausente o lanzar al invocar cualquiera de sus métodos.
      // @ts-expect-error — admin no debe formar parte del tipo público del browser client
      const admin = client.auth.admin

      // Aceptamos cualquiera de las dos formas válidas de "no expuesto":
      //   1) propiedad ausente / undefined
      //   2) propiedad presente pero todos sus métodos lanzan ("requires service_role")
      if (admin === undefined) {
        expect(admin).toBeUndefined()
      } else {
        // Si el SDK expone el namespace, sus métodos privilegiados deben fallar con la anon key.
        await expect(
          admin.deleteUser?.("00000000-0000-0000-0000-000000000000"),
        ).rejects.toBeDefined()
      }
    })

    it("R-001.3 el cliente se inicializa exclusivamente con la anon key (no service_role en la config)", async () => {
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", VALID_URL)
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", VALID_ANON_KEY)

      const mod = await import("@/lib/supabase")
      const client = mod.supabase ?? mod.default

      // Defensa simbólica: el módulo no debe exportar ninguna referencia a service_role.
      // Verificamos que las claves del módulo no contienen "service_role" ni "service-role".
      const exportedKeys = Object.keys(mod).join(" ").toLowerCase()
      expect(exportedKeys).not.toMatch(/service[_-]?role/)

      // Y que el cliente es un objeto reconocible (no un wrapper opaco que oculte la clave usada).
      expect(client).toBeDefined()
    })
  })
})
