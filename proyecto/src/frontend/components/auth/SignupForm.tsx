"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useAuth } from "@/lib/auth/useAuth"
import { EMAIL_RE, PASSWORD_MIN_LENGTH } from "@/lib/constants"
import PasswordRulesHint from "./PasswordRulesHint"
import VerifyEmailScreen from "./VerifyEmailScreen"

function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim())
}

function isValidPassword(pwd: string): boolean {
  return pwd.length >= PASSWORD_MIN_LENGTH && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd)
}

/**
 * Formulario de registro (R-003): email + password + consentimiento GDPR.
 * - Validación cliente estricta antes de invocar signUp.
 * - Mensaje neutro anti-enumeración cuando Supabase responde con error.
 * - Éxito → renderiza VerifyEmailScreen (sin navegación).
 */
/** Mensaje neutro anti-enumeración (R-003): idéntico en éxito y error. */
const NEUTRAL_SIGNUP_MSG =
  "Si el email es válido, recibirás un correo de confirmación. Revisa tu email."

export default function SignupForm() {
  const { signUp } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [privacyAccepted, setPrivacyAccepted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [neutralMessage, setNeutralMessage] = useState<string | null>(null)
  const [succeededEmail, setSucceededEmail] = useState<string | null>(null)

  const emailOk = isValidEmail(email)
  const passwordOk = isValidPassword(password)
  const formValid = emailOk && passwordOk && privacyAccepted

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setNeutralMessage(null)
    if (!formValid) return
    setSubmitting(true)
    try {
      const res = await signUp({ email, password })
      if (res && (res as { error?: unknown }).error) {
        setNeutralMessage(NEUTRAL_SIGNUP_MSG)
      } else {
        setSucceededEmail(email)
      }
    } catch {
      setNeutralMessage(NEUTRAL_SIGNUP_MSG)
    } finally {
      setSubmitting(false)
    }
  }

  if (succeededEmail) {
    return <VerifyEmailScreen email={succeededEmail} />
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 max-w-md mx-auto space-y-4" noValidate>
      <h1 className="text-lg font-semibold text-ink-primary">Crear cuenta</h1>

      <div>
        <label htmlFor="signup-email" className="label-caps block mb-1">
          Email
        </label>
        <input
          id="signup-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input w-full"
          autoComplete="email"
          required
        />
      </div>

      <div>
        <label htmlFor="signup-password" className="label-caps block mb-1">
          Contraseña
        </label>
        <input
          id="signup-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input w-full"
          autoComplete="new-password"
          required
        />
        <PasswordRulesHint />
      </div>

      <div className="flex items-start gap-2">
        <input
          id="signup-privacy"
          type="checkbox"
          checked={privacyAccepted}
          onChange={(e) => setPrivacyAccepted(e.target.checked)}
          className="mt-0.5"
        />
        <label htmlFor="signup-privacy" className="text-sm text-on-surface-variant">
          Acepto la{" "}
          <Link href="/privacy" className="text-accent-terra underline">
            Política de Privacidad
          </Link>
          . Esta aplicación tiene carácter informativo y educativo; no constituye asesoramiento financiero.
        </label>
      </div>

      <div className="flex items-start gap-2">
        <input
          id="signup-marketing"
          type="checkbox"
          className="mt-0.5"
        />
        <label htmlFor="signup-marketing" className="text-sm text-on-surface-variant">
          Acepto recibir comunicaciones sobre novedades y mejoras del producto (opcional).
        </label>
      </div>

      {neutralMessage ? (
        <p className="text-sm text-on-surface-variant" role="status">
          {neutralMessage}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={!formValid || submitting}
        className="btn-primary w-full disabled:opacity-50"
      >
        {submitting ? "Creando cuenta..." : "Crear cuenta"}
      </button>
    </form>
  )
}
