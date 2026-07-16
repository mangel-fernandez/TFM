"use client"

import { useLocale } from "next-intl"

/**
 * Locale de `Intl.NumberFormat`/`toLocaleString` a partir del idioma de la
 * app (next-intl), no del sistema operativo/navegador del usuario. Antes,
 * varios componentes llamaban `toLocaleString(undefined, ...)` o pasaban
 * `"en-US"` fijo: dos usuarios con el mismo idioma de app podían ver los
 * números formateados de forma distinta (o inconsistente entre sí) según
 * su SO — desconectado por completo del idioma que configuran en la propia
 * aplicación (bug real, detectado 2026-07-16 al correr la suite en un
 * entorno distinto por primera vez; ver decisions-log.md).
 */
export function useNumberLocale(): string {
  const locale = useLocale()
  return locale === "es" ? "es-ES" : "en-US"
}

/** Variante no-hook para funciones que reciben el locale como parámetro. */
export function numberLocaleFor(locale: string): string {
  return locale === "es" ? "es-ES" : "en-US"
}

/** Formateador seguro que fuerza el separador de miles ('always') para 4 cifras */
export function formatNumber(val: number, numLocale: string, options?: Intl.NumberFormatOptions): string {
  return val.toLocaleString(numLocale, { useGrouping: "always" as any, ...options })
}
