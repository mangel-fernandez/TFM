"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useAuth } from "@/lib/auth/useAuth"
import { EMAIL_RE, PASSWORD_MIN_LENGTH } from "@/lib/constants"
import VerifyEmailScreen from "./VerifyEmailScreen"

const RATE_LIMIT_KEY = "signup_rate_limit_until"
const RATE_LIMIT_MS = 60 * 60 * 1000 // 1 hora (ventana de Supabase free tier)

function isValidEmail(e: string) { return EMAIL_RE.test(e.trim()) }
function isValidPassword(p: string) {
  return p.length >= PASSWORD_MIN_LENGTH && /[A-Z]/.test(p) && /[0-9]/.test(p)
}
function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false
  const e = err as { status?: number; message?: string; code?: string }
  return (
    e.status === 429 ||
    e.code === "over_email_send_rate_limit" ||
    (typeof e.message === "string" && /rate.?limit/i.test(e.message))
  )
}
function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

export default function SignupForm() {
  const { signUp } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPwd, setShowPwd] = useState(false)
  const [privacyAccepted, setPrivacyAccepted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [neutralMsg, setNeutralMsg] = useState<string | null>(null)
  const [succeededEmail, setSucceededEmail] = useState<string | null>(null)

  // Rate-limit countdown
  const [rateLimitUntil, setRateLimitUntil] = useState<number | null>(null)
  const [countdown, setCountdown] = useState("")

  useEffect(() => {
    try {
      const stored = localStorage.getItem(RATE_LIMIT_KEY)
      if (stored) {
        const until = parseInt(stored, 10)
        if (until > Date.now()) setRateLimitUntil(until)
        else localStorage.removeItem(RATE_LIMIT_KEY)
      }
    } catch { /* noop */ }
  }, [])

  useEffect(() => {
    if (!rateLimitUntil) return
    function tick() {
      const remaining = rateLimitUntil! - Date.now()
      if (remaining <= 0) {
        setRateLimitUntil(null)
        setCountdown("")
        try { localStorage.removeItem(RATE_LIMIT_KEY) } catch { /* noop */ }
      } else {
        setCountdown(formatCountdown(remaining))
      }
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [rateLimitUntil])

  const emailOk = isValidEmail(email)
  const passwordOk = isValidPassword(password)
  const formValid = emailOk && passwordOk && privacyAccepted
  const isRateLimited = !!rateLimitUntil

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setNeutralMsg(null)
    if (!formValid || isRateLimited) return
    setSubmitting(true)
    try {
      const res = await signUp({ email, password })
      const err = res && (res as { error?: unknown }).error
      if (err) {
        if (isRateLimitError(err)) {
          const until = Date.now() + RATE_LIMIT_MS
          setRateLimitUntil(until)
          try { localStorage.setItem(RATE_LIMIT_KEY, until.toString()) } catch { /* noop */ }
        } else {
          setNeutralMsg("Si el email es válido, recibirás un correo de confirmación. Revisa tu bandeja de entrada.")
        }
      } else {
        setSucceededEmail(email)
      }
    } catch {
      setNeutralMsg("Error de conexión, inténtalo de nuevo.")
    } finally {
      setSubmitting(false)
    }
  }

  if (succeededEmail) return <VerifyEmailScreen email={succeededEmail} />

  return (
    <div className="w-full max-w-[440px] z-10">
      {/* Brand Header */}
      <div className="text-center mb-stack-lg flex flex-col items-center">
        <div className="flex items-center justify-center mb-stack-sm">
          <svg className="overflow-visible drop-shadow-sm" xmlns="http://www.w3.org/2000/svg" width="42" height="42" viewBox="0 0 24 24" fill="none"
            stroke="#D97757" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 1 0 0-8c-2 0-4 1.33-6 4Z" />
          </svg>
        </div>
        <h1
          className="font-display-lg mb-2 text-ink-primary"
          style={{ fontSize: "30px", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1 }}
        >
          Crear cuenta
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant" style={{ maxWidth: "300px" }}>
          Accede a todas las funcionalidades guardando tu cartera y configuración.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl p-6 relative overflow-hidden bg-surface-container-lowest border border-divider"
        noValidate
      >
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-accent-terra to-transparent opacity-70" />

        <div className="flex flex-col gap-stack-sm">
          {/* Rate limit alert */}
          {isRateLimited && (
            <div className="auth-warn-box" role="alert">
              <span className="material-symbols-outlined text-status-gold text-[20px] mt-0.5 shrink-0">schedule</span>
              <div>
                <p className="text-sm font-medium text-ink-primary">Límite de envío de emails alcanzado</p>
                <p className="text-sm mt-0.5 text-on-surface-variant">
                  El servicio de correo tiene un límite de 2 emails/hora. Podrás registrarte de nuevo en{" "}
                  <span className="font-data-sm font-medium text-accent-terra">{countdown}</span>.
                </p>
              </div>
            </div>
          )}

          {/* Email */}
          <div className="flex flex-col gap-1">
            <label htmlFor="signup-email" className="label-caps">Correo electrónico</label>
            <div className="relative">
              <span className="auth-icon absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px]">
                mail
              </span>
              <input
                id="signup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="auth-input"
                autoComplete="email"
                placeholder="usuario@ejemplo.com"
                disabled={isRateLimited}
                required
              />
            </div>
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1">
            <label htmlFor="signup-password" className="label-caps">Contraseña</label>
            <div className="relative">
              <span className="auth-icon absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px]">
                lock
              </span>
              <input
                id="signup-password"
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="auth-input auth-input-r"
                autoComplete="new-password"
                placeholder="••••••••••••"
                disabled={isRateLimited}
                required
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="auth-icon-btn absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px]"
                aria-label={showPwd ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {showPwd ? "visibility" : "visibility_off"}
              </button>
            </div>
            <ul className="mt-1 text-xs space-y-0.5 list-disc list-inside text-outline">
              <li className={password.length >= PASSWORD_MIN_LENGTH ? "text-positive" : ""}>
                Al menos {PASSWORD_MIN_LENGTH} caracteres
              </li>
              <li className={/[A-Z]/.test(password) ? "text-positive" : ""}>
                Al menos una letra mayúscula
              </li>
              <li className={/[0-9]/.test(password) ? "text-positive" : ""}>
                Al menos un número
              </li>
            </ul>
          </div>

          {/* Privacy */}
          <div className="flex items-start gap-2 mt-1">
            <input
              id="signup-privacy"
              type="checkbox"
              checked={privacyAccepted}
              onChange={(e) => setPrivacyAccepted(e.target.checked)}
              className="mt-0.5 accent-accent-terra"
              disabled={isRateLimited}
            />
            <label htmlFor="signup-privacy" className="text-sm leading-relaxed text-on-surface-variant">
              Acepto la{" "}
              <Link href="/privacy" className="text-accent-terra underline underline-offset-2">
                Política de Privacidad
              </Link>
              . Esta aplicación tiene carácter informativo y educativo; no constituye asesoramiento financiero.
            </label>
          </div>

          {neutralMsg && (
            <p className="text-sm text-on-surface-variant" role="status">{neutralMsg}</p>
          )}

          <div className="mt-2">
            <button
              type="submit"
              disabled={!formValid || submitting || isRateLimited}
              className="btn-cta group"
            >
              {submitting ? "Creando cuenta…" : (
                <>
                  Crear cuenta
                  <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Login link */}
      <div className="mt-stack-md">
        <div className="flex items-center gap-3 mb-stack-md">
          <div className="flex-1 h-px bg-divider" />
          <span className="text-xs font-medium uppercase tracking-widest text-outline opacity-50">o</span>
          <div className="flex-1 h-px bg-divider" />
        </div>
        <Link href="/login" className="auth-cta-link">
          <span className="material-symbols-outlined text-[18px] text-accent-terra">login</span>
          Ya tengo cuenta — Iniciar sesión
        </Link>
      </div>

      <div className="mt-stack-md text-center" style={{ opacity: 0.25 }}>
        <span className="font-data-sm text-ink-primary" style={{ fontSize: "11px" }}>
          v0.2.0 · TFM · MiFID II Compliant
        </span>
      </div>
    </div>
  )
}
