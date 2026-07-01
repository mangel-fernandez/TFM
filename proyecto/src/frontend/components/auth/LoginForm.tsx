"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth/useAuth"

interface LoginFormProps {
  nextUrl: string | null
}

/**
 * Login por email + password (R-004.1, .3, .4, .5, .7).
 * - Mensajes de error anti-enumeración.
 * - Redirige a nextUrl sanitizado o "/" al éxito.
 * - Errores de red muestran mensaje de conexión; el botón se rehabilita.
 */
export default function LoginForm({ nextUrl }: LoginFormProps) {
  const { signInWithPassword } = useAuth()
  const router = useRouter()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await signInWithPassword({ email, password })
      const err = res && (res as { error?: { code?: string; message?: string } | null }).error
      if (err) {
        if (err.code === "email_not_confirmed") {
          setError("Confirma tu email antes de iniciar sesión.")
        } else {
          setError("Email o contraseña incorrectos.")
        }
        return
      }
      router.push(nextUrl || "/")
    } catch {
      setError("Error de conexión, inténtalo de nuevo.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="login-email" className="label-caps block mb-1">
          Email
        </label>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input w-full"
          autoComplete="email"
          required
        />
      </div>

      <div>
        <label htmlFor="login-password" className="label-caps block mb-1">
          Contraseña
        </label>
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input w-full"
          autoComplete="current-password"
          required
        />
      </div>

      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="btn-primary w-full disabled:opacity-50"
      >
        {submitting ? "Entrando..." : "Iniciar sesión"}
      </button>
    </form>
  )
}
