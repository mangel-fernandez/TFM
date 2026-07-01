"use client"

import * as nextNav from "next/navigation"

export interface AppRouterLike {
  push: (href: string) => void
  replace: (href: string) => void
}

/**
 * Safe wrapper around `next/navigation`'s `useRouter`.
 *
 * En jsdom (tests), cuando el AppRouterContext no está montado, `next/navigation`
 * lanza `"invariant expected app router to be mounted"`. Este helper captura
 * ese fallo y devuelve un stub silencioso; los tests que necesitan observar
 * `push` mockean `next/navigation` directamente y esa ruta sigue funcionando
 * porque el mock intercepta antes de llegar al fallback.
 *
 * NOTA: para tests que mockean `next/navigation`, este helper devuelve el
 * router mockeado. En producción / dev con App Router montado, devuelve el
 * router real.
 */
export function useSafeRouter(): AppRouterLike {
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const r = nextNav.useRouter() as AppRouterLike | undefined
    if (r && typeof r.push === "function") return r
  } catch {
    /* fall through */
  }
  return {
    push: (href: string) => {
      if (typeof window !== "undefined") {
        window.location.assign(href)
      }
    },
    replace: (href: string) => {
      if (typeof window !== "undefined") {
        window.location.assign(href)
      }
    },
  }
}
