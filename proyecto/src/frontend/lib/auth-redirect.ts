/**
 * Helpers de sanitización de URLs de redirección post-login.
 *
 * Regla anti open-redirect: solo aceptamos rutas internas absolutas ("/..."),
 * rechazando cualquier valor que empiece por "//" (protocol-relative) o "/\"
 * (Windows backslash) — vectores típicos de open-redirect.
 *
 * Cualquier otro input (null, string vacío, URL externa, path sin "/", etc.)
 * devuelve null → el caller debe fallback a "/".
 */
export function sanitizeNextUrl(next: string | null | undefined): string | null {
  if (!next || typeof next !== "string") return null
  if (next.length === 0) return null
  if (!next.startsWith("/")) return null
  // Bloquea "//evil.com" (protocol-relative) y "/\\evil.com" (Windows).
  if (next.startsWith("//")) return null
  if (next.startsWith("/\\")) return null
  return next
}
