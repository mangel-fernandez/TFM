/**
 * Barrel export para el módulo de autenticación (F-012).
 * Permite importar desde "@/lib/auth" sin especificar fichero interno.
 */

export { AuthProvider, AuthContext } from "./AuthProvider"
export type { AuthContextValue } from "./AuthProvider"
export { useAuth } from "./useAuth"
export { useRequireAuth } from "./useRequireAuth"
