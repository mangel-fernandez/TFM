/**
 * Constantes compartidas de dominio para la app frontend.
 * Centralizadas aquí para evitar duplicación entre componentes de onboarding
 * y perfil (F-012 R-007/R-008).
 */

/** Divisas soportadas (sincronizadas con ALLOWED_CURRENCIES del backend). */
export const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "JPY"] as const

/** Perfiles de riesgo soportados (sincronizados con ALLOWED_RISK_PROFILES del backend). */
export const RISK_PROFILES = ["conservative", "moderate", "aggressive"] as const

/** Regex básica de validación de email (lado cliente). */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Longitud mínima de contraseña requerida en registro. */
export const PASSWORD_MIN_LENGTH = 8
