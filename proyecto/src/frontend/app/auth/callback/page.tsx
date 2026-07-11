"use client"

import { Suspense, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { supabase } from "@/lib/supabase"

function CallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const code = searchParams.get("code")
    const nextRoute = searchParams.get("next") || "/login?verified=1"

    if (!code) {
      router.replace("/login?error=auth")
      return
    }

    supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) {
        router.replace("/login?error=auth")
      } else {
        router.replace(nextRoute)
      }
    })
  }, [router, searchParams])

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-on-surface-variant">
        <span
          className="material-symbols-outlined text-[32px] animate-spin"
          style={{ animationDuration: "1.2s" }}
        >
          progress_activity
        </span>
        <p className="text-sm">Verificando email…</p>
      </div>
    </div>
  )
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <CallbackContent />
    </Suspense>
  )
}
