"use client"

import React from "react"
import { ProfileView } from "@/components/profile/ProfileView"
import { useRequireAuth } from "@/lib/auth/useRequireAuth"

/**
 * Página /profile (F-012 R-008).
 * Protegida por `useRequireAuth`: Guest → redirect a /login?next=/profile (R-008.2).
 * El contenido se monta siempre; ProfileView tolera user=null hasta que el hook
 * dispare la redirección.
 */
export default function ProfilePage() {
  const { user, isLoading } = useRequireAuth()

  if (isLoading) {
    return (
      <main className="min-h-screen p-6">
        <p className="text-sm text-gray-600">Cargando…</p>
      </main>
    )
  }

  if (!user) {
    // useRequireAuth ya disparó la redirección; no rendericemos contenido protegido.
    return null
  }

  return (
    <main className="min-h-screen p-6 max-w-3xl mx-auto">
      <ProfileView />
    </main>
  )
}
