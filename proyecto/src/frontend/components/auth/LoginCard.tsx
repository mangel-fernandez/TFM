"use client"

import React, { useState } from "react"
import LoginForm from "./LoginForm"
import MagicLinkForm from "./MagicLinkForm"

interface LoginCardProps {
  nextUrl: string | null
}

type Method = "password" | "magic"

/**
 * Contenedor con tabs [Password | Magic Link].
 * El estado del método vive local; cambiar de pestaña no navega.
 */
const TAB_BASE = "px-3 py-2 text-sm"
const TAB_ACTIVE = `${TAB_BASE} text-ink-primary border-b-2 border-accent-terra`
const TAB_INACTIVE = `${TAB_BASE} text-on-surface-variant`

export default function LoginCard({ nextUrl }: LoginCardProps) {
  const [method, setMethod] = useState<Method>("password")

  return (
    <div className="card p-6 max-w-md mx-auto">
      <h1 className="text-lg font-semibold text-ink-primary mb-4">Iniciar sesión</h1>

      <div role="tablist" aria-label="Método de acceso" className="flex gap-2 mb-4 border-b border-divider">
        <button
          role="tab"
          type="button"
          aria-selected={method === "password"}
          onClick={() => setMethod("password")}
          className={method === "password" ? TAB_ACTIVE : TAB_INACTIVE}
        >
          Contraseña
        </button>
        <button
          role="tab"
          type="button"
          aria-selected={method === "magic"}
          onClick={() => setMethod("magic")}
          className={method === "magic" ? TAB_ACTIVE : TAB_INACTIVE}
        >
          Magic link
        </button>
      </div>

      {method === "password" ? (
        <LoginForm nextUrl={nextUrl} />
      ) : (
        <MagicLinkForm />
      )}
    </div>
  )
}
