import "@testing-library/jest-dom"
import { vi } from "vitest"
import esMessages from "./messages/es.json"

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
