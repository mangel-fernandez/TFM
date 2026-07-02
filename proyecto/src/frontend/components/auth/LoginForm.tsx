"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth/useAuth"

interface LoginFormProps {
  nextUrl: string | null
  onForgotPassword?: () => void
}

const ICON_INPUT_CLS =
  "w-full border border-outline-variant bg-surface-container-low rounded-lg py-[11px] pl-10 pr-4 " +
  "font-data-sm text-on-surface outline-none transition-all placeholder:text-outline " +
  "focus:border-accent-terra focus:ring-1 focus:ring-accent-terra/30"

export default function LoginForm({ nextUrl, onForgotPassword }: LoginFormProps) {
  const { signInWithPassword } = useAuth()
  const router = useRouter()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-stack-sm" noValidate>
      {/* Email */}
      <div className="flex flex-col gap-1">
        <label htmlFor="login-email" className="label-caps">
          Correo electrónico
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-outline material-symbols-outlined text-[18px] pointer-events-none">
            mail
          </span>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={ICON_INPUT_CLS}
            autoComplete="email"
            placeholder="usuario@ejemplo.com"
            required
          />
        </div>
      </div>

      {/* Password */}
      <div className="flex flex-col gap-1">
        <div className="flex justify-between items-center">
          <label htmlFor="login-password" className="label-caps">
            Contraseña
          </label>
          <button
            type="button"
            onClick={onForgotPassword}
            className="font-data-sm text-on-surface-variant hover:text-accent-terra transition-colors"
            style={{ fontSize: "12px" }}
          >
            ¿Olvidaste tu contraseña?
          </button>
        </div>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-outline material-symbols-outlined text-[18px] pointer-events-none">
            key
          </span>
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${ICON_INPUT_CLS} pr-10`}
            autoComplete="current-password"
            placeholder="••••••••••••"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-ink-primary transition-colors"
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            <span className="material-symbols-outlined text-[18px]">
              {showPassword ? "visibility" : "visibility_off"}
            </span>
          </button>
        </div>
      </div>

      {error ? (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}

      {/* Submit */}
      <div className="mt-2">
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full py-3 gap-2 group disabled:opacity-50"
        >
          {submitting ? (
            "Entrando..."
          ) : (
            <>
              Iniciar Sesión
              <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">
                arrow_forward
              </span>
            </>
          )}
        </button>
      </div>
    </form>
  )
}
