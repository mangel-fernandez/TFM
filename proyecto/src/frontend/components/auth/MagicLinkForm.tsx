"use client"

import React, { useState } from "react"
import { useAuth } from "@/lib/auth/useAuth"

/**
 * Envío de magic link (R-004.2, .6): siempre muestra el mismo mensaje neutro
 * ("revisa tu email") tanto en éxito como en error → anti-enumeración.
 */
export default function MagicLinkForm() {
  const { signInWithOtp } = useAuth()

  const [email, setEmail] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitting(true)
    try {
      await signInWithOtp({ email })
    } catch {
      // Silenciamos: el mensaje neutro se muestra igualmente.
    } finally {
      setSubmitting(false)
      setSent(true)
    }
  }

  if (sent) {
    return (
      <div className="text-sm text-on-surface-variant" role="status">
        Si el email es válido, recibirás un enlace de acceso. Revisa tu email.
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="magic-email" className="label-caps block mb-1">
          Email
        </label>
        <input
          id="magic-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input w-full"
          autoComplete="email"
          required
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="btn-primary w-full disabled:opacity-50"
      >
        {submitting ? "Enviando..." : "Enviar enlace"}
      </button>
    </form>
  )
}
