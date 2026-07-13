"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { supabase } from "@/lib/supabase"
import { PASSWORD_MIN_LENGTH } from "@/lib/constants"

type Stage = "loading" | "ready" | "success" | "invalid"

function isValidPassword(pwd: string) {
  return pwd.length >= PASSWORD_MIN_LENGTH && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd)
}

export default function ResetPasswordForm() {
  const router = useRouter()
  const t = useTranslations("auth.reset_password")
  const [stage, setStage] = useState<Stage>("loading")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPwd, setShowPwd] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setStage("ready")
      } else if (event === "SIGNED_IN" && session) {
        setStage("ready")
      }
    })

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setStage("ready")
      else {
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
      setError(t("err_validation"))
      return
    }
    if (password !== confirm) {
      setError(t("err_mismatch"))
      return
    }

    setSubmitting(true)
    try {
      const { error: err } = await supabase.auth.updateUser({ password })
      if (err) throw err
      setStage("success")
      // La contraseña ya se actualizó — no se espera (await) a signOut()
      // porque puede quedarse colgado sin resolver nunca (sesión
      // establecida vía cookie server-side, no en memoria del cliente;
      // confirmado en logs de Supabase: cero llamadas a /logout registradas
      // nunca). Un catch no basta para eso — hay que no bloquear en él.
      supabase.auth.signOut().catch(() => { })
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
        <p className="text-sm">{t("loading")}</p>
      </div>
    )
  }

  if (stage === "invalid") {
    return (
      <div className="w-full max-w-[440px] z-10 text-center flex flex-col items-center gap-stack-md">
        <div
          className="w-12 h-12 rounded-lg flex items-center justify-center"
          style={{ background: "rgba(255,107,107,0.12)", border: "1px solid rgba(255,107,107,0.2)" }}
        >
          <span className="material-symbols-outlined text-[24px] text-error">link_off</span>
        </div>
        <div>
          <h2 className="font-headline-md text-headline-md mb-1 text-ink-primary">
            {t("invalid_title")}
          </h2>
          <p className="text-sm text-on-surface-variant">
            {t("invalid_desc")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.replace("/login")}
          className="btn-cta"
          style={{ maxWidth: "280px" }}
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          {t("btn_back_login")}
        </button>
      </div>
    )
  }

  if (stage === "success") {
    return (
      <div className="w-full max-w-[440px] z-10 text-center flex flex-col items-center gap-stack-md">
        <div
          className="w-12 h-12 rounded-lg flex items-center justify-center"
          style={{ background: "rgba(46,125,50,0.15)", border: "1px solid rgba(46,125,50,0.3)" }}
        >
          <span className="material-symbols-outlined text-[24px] text-positive">check_circle</span>
        </div>
        <div>
          <h2 className="font-headline-md text-headline-md mb-1 text-ink-primary">
            {t("success_title")}
          </h2>
          <p className="text-sm text-on-surface-variant">
            {t("success_desc")}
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
        <div className="w-12 h-12 rounded-lg flex items-center justify-center mb-stack-sm shadow-sm bg-surface-container-high border border-outline-variant">
          <span className="material-symbols-outlined text-[24px] text-ink-primary">lock_reset</span>
        </div>
        <h1
          className="font-display-lg mb-2 text-ink-primary"
          style={{ fontSize: "30px", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1 }}
        >
          {t("title")}
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant" style={{ maxWidth: "300px" }}>
          {t("subtitle")}
        </p>
      </div>

      <div className="rounded-xl p-6 relative overflow-hidden bg-surface-container-lowest border border-divider">
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-accent-terra to-transparent opacity-70" />

        <form onSubmit={handleSubmit} className="flex flex-col gap-stack-sm" noValidate>
          {/* Nueva contraseña */}
          <div className="flex flex-col gap-1">
            <label htmlFor="new-password" className="label-caps">{t("new_password_label")}</label>
            <div className="relative">
              <span className="auth-icon absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px]">
                lock
              </span>
              <input
                id="new-password"
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="auth-input auth-input-r"
                autoComplete="new-password"
                placeholder="••••••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="auth-icon-btn absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px]"
                aria-label={showPwd ? t("hide_password") : t("show_password")}
              >
                {showPwd ? "visibility" : "visibility_off"}
              </button>
            </div>
            <ul className="mt-1 text-xs space-y-0.5 list-disc list-inside text-outline">
              <li className={password.length >= PASSWORD_MIN_LENGTH ? "text-positive" : ""}>
                {t("pwd_req_length", { min: PASSWORD_MIN_LENGTH })}
              </li>
              <li className={/[A-Z]/.test(password) ? "text-positive" : ""}>
                {t("pwd_req_upper")}
              </li>
              <li className={/[0-9]/.test(password) ? "text-positive" : ""}>
                {t("pwd_req_number")}
              </li>
            </ul>
          </div>

          {/* Confirmar contraseña */}
          <div className="flex flex-col gap-1">
            <label htmlFor="confirm-password" className="label-caps">{t("confirm_password_label")}</label>
            <div className="relative">
              <span className="auth-icon absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px]">
                lock_open
              </span>
              <input
                id="confirm-password"
                type={showConfirm ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="auth-input auth-input-r"
                autoComplete="new-password"
                placeholder="••••••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="auth-icon-btn absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px]"
                aria-label={showConfirm ? t("hide_password") : t("show_password")}
              >
                {showConfirm ? "visibility" : "visibility_off"}
              </button>
            </div>
            {confirm.length > 0 && (
              <p className={`text-xs mt-0.5 ${confirmOk ? "text-positive" : "text-error"}`}>
                {confirmOk ? t("confirm_match") : t("confirm_mismatch")}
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
              className="btn-cta group"
            >
              {submitting ? t("btn_submitting") : (
                <>
                  {t("btn_submit")}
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
