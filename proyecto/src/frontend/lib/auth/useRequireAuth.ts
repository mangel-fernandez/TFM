"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth/useAuth"
import { sanitizeNextUrl } from "@/lib/auth-redirect"

/**
 * Hook de protección de rutas (F-012 R-009.2/.3/.4).
 *
 * Comportamiento:
 * - `isLoading === true` → no redirige (evita flash de contenido protegido).
 * - `isLoading === false && user === null` → `router.push("/login?next=<pathname>")`
 *   con `next` sanitizado por `sanitizeNextUrl` (interno-only, anti open-redirect).
 * - `user` presente → no hace nada; devuelve `{ user, isLoading }` para que la
 *   página muestre spinner o el contenido protegido.
 */
export function useRequireAuth() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (isLoading) return
    if (user) return
    const safeNext = sanitizeNextUrl(pathname) ?? "/"
    router.push(`/login?next=${encodeURIComponent(safeNext)}`)
  }, [isLoading, user, pathname, router])

  return { user, isLoading }
}

export default useRequireAuth
