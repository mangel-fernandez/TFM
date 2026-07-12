"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useAuth } from "@/lib/auth/useAuth"

interface LoginFormProps {
  nextUrl: string | null
  onForgotPassword?: () => void
}

export default function LoginForm({ nextUrl, onForgotPassword }: LoginFormProps) {
  const { signInWithPassword } = useAuth()
  const router = useRouter()
  const t = useTranslations("auth.login_form")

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
          setError(t("err_unconfirmed"))
        } else {
          setError(t("err_wrong_creds"))
        }
        return
      }
      router.push(nextUrl || "/")
    } catch {
      setError(t("err_network"))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-stack-sm" noValidate>
      {/* Email */}
      <div className="flex flex-col gap-1">
        <label htmlFor="login-email" className="label-caps">{t("email_label")}</label>
        <div className="relative">
          <span className="auth-icon absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px]">
            mail
          </span>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="auth-input"
            autoComplete="email"
            placeholder={t("email_placeholder")}
            required
          />
        </div>
      </div>

      {/* Password */}
      <div className="flex flex-col gap-1">
        <div className="flex justify-between items-center">
          <label htmlFor="login-password" className="label-caps">{t("password_label")}</label>
          <button
            type="button"
            onClick={onForgotPassword}
            className="auth-muted-link font-data-sm hover:text-accent-terra"
            style={{ fontSize: "12px" }}
          >
            {t("forgot_link")}
          </button>
        </div>
        <div className="relative">
          <span className="auth-icon absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px]">
            key
          </span>
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="auth-input auth-input-r"
            autoComplete="current-password"
            placeholder="••••••••••••"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="auth-icon-btn absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px]"
            aria-label={showPassword ? t("hide_password") : t("show_password")}
          >
            {showPassword ? "visibility" : "visibility_off"}
          </button>
        </div>
      </div>

      {error && (
        <p className="text-sm text-error" role="alert">{error}</p>
      )}

      <div className="mt-2">
        <button
          type="submit"
          disabled={submitting}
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
  )
}
