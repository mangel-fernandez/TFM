"use client"

import React, { useState } from "react"
import { useAuth } from "@/lib/auth/useAuth"

interface ForgotPasswordFormProps {
  onBack: () => void
}

export default function ForgotPasswordForm({ onBack }: ForgotPasswordFormProps) {
  const { resetPasswordForEmail } = useAuth()

  const [email, setEmail] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitting(true)
    try {
      await resetPasswordForEmail(email)
    } catch {
      // Silencioso: mensaje neutro anti-enumeración
    } finally {
      setSubmitting(false)
      setSent(true)
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-stack-md">
        <div className="auth-info-box" role="status">
          <span className="material-symbols-outlined text-accent-terra text-[20px] mt-0.5 shrink-0">
            mark_email_read
          </span>
          <p className="text-sm leading-relaxed text-on-surface-variant">
            Si existe una cuenta con ese email, recibirás un enlace para restablecer tu contraseña.
            Revisa tu bandeja de entrada.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1 text-sm text-on-surface-variant hover:text-ink-primary transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          Volver al inicio de sesión
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-stack-sm" noValidate>
      <p className="text-sm leading-relaxed text-on-surface-variant">
        Introduce tu email y te enviaremos un enlace para restablecer tu contraseña.
      </p>

      <div className="flex flex-col gap-1">
        <label htmlFor="forgot-email" className="label-caps">Correo electrónico</label>
        <div className="relative">
          <span className="auth-icon absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px]">
            mail
          </span>
          <input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="auth-input"
            autoComplete="email"
            placeholder="usuario@ejemplo.com"
            required
          />
        </div>
      </div>

      <div className="mt-2 flex flex-col gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="btn-cta"
        >
          {submitting ? "Enviando..." : (
            <>
              <span className="material-symbols-outlined text-[18px]">send</span>
              Enviar enlace de recuperación
            </>
          )}
        </button>
        <button
          type="button"
          onClick={onBack}
          className="flex items-center justify-center gap-1 text-sm text-on-surface-variant hover:text-ink-primary transition-colors py-2"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          Volver
        </button>
      </div>
    </form>
  )
}
