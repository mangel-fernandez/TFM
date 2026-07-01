"use client"

import React, { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { useAuth } from "@/lib/auth/useAuth"
import { api } from "@/lib/api"
import { sanitizeNextUrl } from "@/lib/auth-redirect"
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard"

/**
 * Página /onboarding (F-012 R-007).
 *
 * - Guest → redirect `/login?next=/onboarding` (R-007 sanity, R-009).
 * - Autenticado con `onboarding_completed=true` → redirect a "/" (R-007.6).
 *   Detección: GET /api/user/me al montar. Si el hook `useAuth` expone
 *   `preferences.onboarding_completed=true`, también se acepta.
 * - Otro caso: renderiza el wizard.
 */
export default function OnboardingPage() {
  const authCtx = useAuth() as {
    user: unknown
    isLoading: boolean
    preferences?: { onboarding_completed?: boolean }
  }
  const { user, isLoading } = authCtx
  const router = useRouter()
  const pathname = usePathname() ?? "/onboarding"
  const [ready, setReady] = useState(false)
  const [alreadyDone, setAlreadyDone] = useState(false)

  // Short-circuit: si useAuth expone `preferences.onboarding_completed`,
  // úsalo sin esperar al /me.
  const hookPrefsCompleted =
    authCtx.preferences?.onboarding_completed === true

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      const safeNext = sanitizeNextUrl(pathname) ?? "/onboarding"
      router.push(`/login?next=${encodeURIComponent(safeNext)}`)
      return
    }
    if (hookPrefsCompleted) {
      setAlreadyDone(true)
      router.push("/")
      return
    }
    // Fallback: verifica onboarding_completed vía /me antes de mostrar wizard.
    let cancelled = false
    ;(async () => {
      try {
        const me = await api.userMe()
        if (cancelled) return
        if (me.preferences?.onboarding_completed) {
          setAlreadyDone(true)
          router.push("/")
          return
        }
        setReady(true)
      } catch {
        // Si /me falla, seguimos mostrando el wizard — no bloqueamos onboarding.
        if (!cancelled) setReady(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [isLoading, user, hookPrefsCompleted, router, pathname])

  if (isLoading || !user || alreadyDone) return null
  if (!ready) return null

  return (
    <main className="min-h-screen p-6">
      <OnboardingWizard />
    </main>
  )
}
