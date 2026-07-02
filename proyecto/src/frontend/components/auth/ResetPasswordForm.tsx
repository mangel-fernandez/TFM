"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { PASSWORD_MIN_LENGTH } from "@/lib/constants"

type Stage = "loading" | "ready" | "success" | "invalid"

const ICON_INPUT_CLS =
  "w-full border border-outline-variant bg-surface-container-low rounded-lg py-[11px] pl-10 pr-10 " +
  "font-data-sm text-on-surface outline-none transition-all placeholder:text-outline " +
  "focus:border-accent-terra focus:ring-1 focus:ring-accent-terra/30"

function isValidPassword(pwd: string) {
  return pwd.length >= PASSWORD_MIN_LENGTH && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd)
}

export default function ResetPasswordForm() {
  const router = useRouter()
  const [stage, setStage] = useState<Stage>("loading")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPwd, setShowPwd] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    // Supabase procesa automáticamente el hash del enlace de recuperación.
    // El evento PASSWORD_RECOVERY confirma que la sesión de recovery es válida.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setStage("ready")
      } else if (event === "SIGNED_IN" && session) {
        // En algunos flows (PKCE) llega SIGNED_IN en lugar de PASSWORD_RECOVERY
        setStage("ready")
      }
    })

    // Comprobar si ya hay sesión activa (hash procesado antes de montar)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setStage("ready")
      else {
        // Sin sesión y sin evento en 3 s → enlace inválido o expirado
        setTimeout(() => {
          setStage((s) => (s === "loading" ? "invalid" : s))
        }, 3000)
      }
    })

    return () => data.subscription.unsubscribe()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!isValidPassword(password)) {
      setError("La contraseña debe tener al menos 8 caracteres, una mayúscula y un número.")
      return
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden.")
      return
    }

    setSubmitting(true)
    try {
      const { error: err } = await supabase.auth.updateUser({ password })
      if (err) throw err
      setStage("success")
      // Cerrar sesión de recovery y redirigir al login
      await supabase.auth.signOut()
      setTimeout(() => router.replace("/login"), 2500)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al actualizar la contraseña."
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // ── Estados de pantalla ──────────────────────────────────────────────────

  if (stage === "loading") {
    return (
      <div className="flex flex-col items-center gap-3 text-on-surface-variant">
        <span className="material-symbols-outlined text-[32px] animate-spin" style={{ animationDuration: "1.2s" }}>
          progress_activity
        </span>
        <p className="text-sm">Verificando enlace de recuperación…</p>
      </div>
    )
  }

  if (stage === "invalid") {
    return (
      <div className="w-full max-w-[440px] z-10 text-center flex flex-col items-center gap-stack-md">
        <div className="w-12 h-12 bg-error-container rounded-lg flex items-center justify-center">
          <span className="material-symbols-outlined text-error text-[24px]">link_off</span>
        </div>
        <div>
          <h2 className="font-headline-md text-headline-md text-ink-primary mb-1">Enlace inválido o expirado</h2>
          <p className="text-sm text-on-surface-variant">
            Este enlace de recuperación ya no es válido. Solicita uno nuevo desde la pantalla de inicio de sesión.
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.replace("/login")}
          className="btn-primary py-3 px-6 gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Volver al inicio de sesión
        </button>
      </div>
    )
  }

  if (stage === "success") {
    return (
      <div className="w-full max-w-[440px] z-10 text-center flex flex-col items-center gap-stack-md">
        <div className="w-12 h-12 bg-ink-primary text-on-primary rounded-lg flex items-center justify-center">
          <span className="material-symbols-outlined text-[24px]">check_circle</span>
        </div>
        <div>
          <h2 className="font-headline-md text-headline-md text-ink-primary mb-1">Contraseña actualizada</h2>
          <p className="text-sm text-on-surface-variant">
            Tu contraseña se ha restablecido correctamente. Redirigiendo al inicio de sesión…
          </p>
        </div>
      </div>
    )
  }

  // ── Formulario ───────────────────────────────────────────────────────────

  const pwdOk = isValidPassword(password)
  const confirmOk = password === confirm && confirm.length > 0

  return (
    <div className="w-full max-w-[440px] z-10">
      {/* Brand Header */}
      <div className="text-center mb-stack-lg flex flex-col items-center">
        <div className="w-12 h-12 bg-ink-primary text-on-primary rounded-lg flex items-center justify-center mb-stack-sm shadow-sm border border-divider">
          <span className="material-symbols-outlined text-[24px]">lock_reset</span>
        </div>
        <h1
          className="font-display-lg text-ink-primary mb-2"
          style={{ fontSize: "30px", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1 }}
        >
          Nueva contraseña
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant" style={{ maxWidth: "300px" }}>
          Elige una contraseña segura para tu cuenta.
        </p>
      </div>

      <div
        className="bg-surface-container-lowest border border-divider rounded-xl relative overflow-hidden"
        style={{ padding: "24px" }}
      >
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-accent-terra to-transparent opacity-60" />

        <form onSubmit={handleSubmit} className="flex flex-col gap-stack-sm" noValidate>
          {/* Nueva contraseña */}
          <div className="flex flex-col gap-1">
            <label htmlFor="new-password" className="label-caps">Nueva contraseña</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-outline material-symbols-outlined text-[18px] pointer-events-none">
                lock
              </span>
              <input
                id="new-password"
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={ICON_INPUT_CLS}
                autoComplete="new-password"
                placeholder="••••••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-ink-primary transition-colors"
                aria-label={showPwd ? "Ocultar" : "Mostrar"}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showPwd ? "visibility" : "visibility_off"}
                </span>
              </button>
            </div>
            <ul className="mt-1 text-xs space-y-0.5 list-disc list-inside text-on-surface-variant">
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

          {/* Confirmar contraseña */}
          <div className="flex flex-col gap-1">
            <label htmlFor="confirm-password" className="label-caps">Confirmar contraseña</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-outline material-symbols-outlined text-[18px] pointer-events-none">
                lock_open
              </span>
              <input
                id="confirm-password"
                type={showConfirm ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={ICON_INPUT_CLS}
                autoComplete="new-password"
                placeholder="••••••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-ink-primary transition-colors"
                aria-label={showConfirm ? "Ocultar" : "Mostrar"}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showConfirm ? "visibility" : "visibility_off"}
                </span>
              </button>
            </div>
            {confirm.length > 0 && (
              <p className={`text-xs mt-0.5 ${confirmOk ? "text-positive" : "text-error"}`}>
                {confirmOk ? "Las contraseñas coinciden" : "Las contraseñas no coinciden"}
              </p>
            )}
          </div>

          {error && (
            <p className="text-sm text-error" role="alert">{error}</p>
          )}

          <div className="mt-2">
            <button
              type="submit"
              disabled={submitting || !pwdOk || !confirmOk}
              className="btn-primary w-full py-3 gap-2 group disabled:opacity-50"
            >
              {submitting ? "Guardando…" : (
                <>
                  Establecer nueva contraseña
                  <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
