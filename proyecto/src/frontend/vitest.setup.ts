import "@testing-library/jest-dom"
import { configure } from "@testing-library/react"
import { vi } from "vitest"
import esMessages from "./messages/es.json"

// El timeout por defecto de waitFor (1000ms) es marginal al correr la suite
// completa con instrumentación de cobertura (@vitest/coverage-v8): la carga
// de CPU añadida empuja algún waitFor por encima del límite aunque el mismo
// test, aislado o sin cobertura, pase con margen. 5s da colchón sin ocultar
// una espera realmente rota (que fallaría igual, solo que más tarde).
configure({ asyncUtilTimeout: 5000 })

// La suite debe ser hermética: lib/supabase.ts lanza en import si faltan las
// vars NEXT_PUBLIC_*, y cargar el .env.local real haría depender los tests
// del entorno de cada máquina. Dummies suficientes para construir el cliente
// (los tests que ejercitan auth ya mockean supabase).
process.env.NEXT_PUBLIC_SUPABASE_URL ??= "https://test.supabase.local"
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= "test-anon-key"

// Mock global de next-intl (F-023): los componentes usan useTranslations pero
// los tests renderizan sin NextIntlClientProvider (que exige contexto de
// servidor). Resolvemos las claves contra el es.json REAL, de modo que los
// tests siguen aservando los literales españoles visibles por el usuario y
// una clave inexistente devuelve su propio path (fallo visible en el assert).
vi.mock("next-intl", () => {
  const resolve = (path: string): unknown =>
    path.split(".").reduce<unknown>(
      (node, part) =>
        typeof node === "object" && node !== null
          ? (node as Record<string, unknown>)[part]
          : undefined,
      esMessages,
    )
  const useTranslations = (namespace?: string) => {
    const t = (key: string, values?: Record<string, unknown>) => {
      const full = namespace ? `${namespace}.${key}` : key
      const raw = resolve(full)
      let text = typeof raw === "string" ? raw : full
      if (values) {
        for (const [k, v] of Object.entries(values)) {
          text = text.replaceAll(`{${k}}`, String(v))
        }
      }
      return text
    }
    return t
  }
  return {
    useTranslations,
    useLocale: () => "es",
    NextIntlClientProvider: ({ children }: { children: unknown }) => children,
  }
})

// Mock global del contexto de divisa (F-037/F-042): los componentes usan
// useCurrency pero los tests renderizan sin CurrencyProvider (mismo patrón
// que el mock de next-intl). Identidad en USD — convertValue no altera los
// importes y formatCurrency replica el formato real con símbolo delante,
// así los asserts existentes sobre precios ($316.22) siguen siendo válidos.
// Locale fijo "en-US" (no `undefined`/locale del SO): coincide con el fix de
// CurrencyProvider.tsx real (2026-07-16) — con `undefined`, un runner Linux
// (CI) y una máquina Windows (local) podían formatear "4000" de forma
// distinta, rompiendo asserts sobre valores ≥1000 solo en uno de los dos.
vi.mock("@/components/providers/CurrencyProvider", () => ({
  CurrencyProvider: ({ children }: { children: unknown }) => children,
  useCurrency: () => ({
    currencyCode: "USD",
    currencySymbol: "$",
    setCurrency: vi.fn(),
    convertValue: (amountInUSD: number) => amountInUSD,
    formatCurrency: (amountInUSD: number, fractions: number = 2) =>
      `$${amountInUSD.toLocaleString("en-US", {
        minimumFractionDigits: fractions,
        maximumFractionDigits: fractions,
      })}`,
  }),
}))

// jsdom no implementa URL.createObjectURL / revokeObjectURL, pero tests R-008.4
// (F-012) los espían para verificar el flujo de descarga blob. Añadimos stubs
// no-op para que `vi.spyOn(URL, "createObjectURL")` encuentre la propiedad.
if (typeof URL.createObjectURL !== "function") {
  URL.createObjectURL = () => ""
}
if (typeof URL.revokeObjectURL !== "function") {
  URL.revokeObjectURL = () => undefined
}

// jsdom no implementa scrollIntoView (usado por la página de chat para
// auto-scroll). Stub no-op para F-014 R-008.
if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => undefined
}

// jsdom no implementa ResizeObserver (requerido por recharts
// ResponsiveContainer en PerformanceChart). Stub no-op.
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
