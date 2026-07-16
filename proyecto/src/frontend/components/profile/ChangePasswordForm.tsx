"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import { useAuth } from "@/lib/auth/useAuth"
import { PASSWORD_MIN_LENGTH } from "@/lib/constants"

function isValidPassword(pwd: string) {
  return pwd.length >= PASSWORD_MIN_LENGTH && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd)
}

/**
 * Formulario "Cambiar contraseña" dentro de Perfil, para un usuario ya
 * autenticado (a diferencia de ResetPasswordForm, que solo actúa tras un
 * enlace de recuperación por email). Reautentica con la contraseña actual
 * antes de llamar a updateUser — Supabase no lo exige, pero sin esa
 * comprobación cualquiera con una sesión abierta (p.ej. en un dispositivo
 * compartido) podría cambiar la contraseña sin conocer la actual.
 */
export function ChangePasswordForm() {
  const { user, signInWithPassword, updatePassword } = useAuth()
  const t = useTranslations("profile.change_password")
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const newPwdOk = isValidPassword(newPassword)
  const confirmOk = newPassword === confirm && confirm.length > 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(false)

    if (!currentPassword) {
      setError(t("err_current_required"))
      return
    }
    if (!newPwdOk) {
      setError(t("err_validation"))
      return
    }
    if (!confirmOk) {
      setError(t("err_mismatch"))
      return
    }
    if (!user?.email) {
      setError(t("err_generic"))
      return
    }

    setSubmitting(true)
    try {
      const { error: authErr } = await signInWithPassword({ email: user.email, password: currentPassword })
      if (authErr) {
        setError(t("err_current_wrong"))
        return
      }
      const { error: updateErr } = await updatePassword(newPassword)
      if (updateErr) {
        setError(updateErr.message || t("err_generic"))
        return
      }
      setSuccess(true)
      setCurrentPassword("")
      setNewPassword("")
      setConfirm("")
    } catch (err) {
      setError(err instanceof Error ? err.message : t("err_generic"))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 max-w-sm" noValidate>
      <div>
        <label htmlFor="current-password" className="block text-sm text-on-surface-variant mb-1">
          {t("lbl_current")}
        </label>
        <div className="relative">
          <input
            id="current-password"
            type={showCurrent ? "text" : "password"}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
            className="input w-full pr-10"
          />
          <button
            type="button"
            onClick={() => setShowCurrent((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px] text-on-surface-variant"
            aria-label={showCurrent ? t("hide_password") : t("show_password")}
          >
            {showCurrent ? "visibility" : "visibility_off"}
          </button>
        </div>
      </div>

      <div>
        <label htmlFor="new-password-field" className="block text-sm text-on-surface-variant mb-1">
          {t("lbl_new")}
        </label>
        <div className="relative">
          <input
            id="new-password-field"
            type={showNew ? "text" : "password"}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            className="input w-full pr-10"
          />
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px] text-on-surface-variant"
            aria-label={showNew ? t("hide_password") : t("show_password")}
          >
            {showNew ? "visibility" : "visibility_off"}
          </button>
        </div>
        <ul className="mt-1 text-xs space-y-0.5 list-disc list-inside text-outline">
          <li className={newPassword.length >= PASSWORD_MIN_LENGTH ? "text-positive" : ""}>
            {t("pwd_req_length", { min: PASSWORD_MIN_LENGTH })}
          </li>
          <li className={/[A-Z]/.test(newPassword) ? "text-positive" : ""}>{t("pwd_req_upper")}</li>
          <li className={/[0-9]/.test(newPassword) ? "text-positive" : ""}>{t("pwd_req_number")}</li>
        </ul>
      </div>

      <div>
        <label htmlFor="confirm-password-field" className="block text-sm text-on-surface-variant mb-1">
          {t("lbl_confirm")}
        </label>
        <input
          id="confirm-password-field"
          type={showNew ? "text" : "password"}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          className="input w-full"
        />
        {confirm.length > 0 && (
          <p className={`text-xs mt-0.5 ${confirmOk ? "text-positive" : "text-error"}`}>
            {confirmOk ? t("confirm_match") : t("confirm_mismatch")}
          </p>
        )}
      </div>

      {error ? (
        <p className="text-sm text-error" role="alert">{error}</p>
      ) : null}
      {success ? (
        <p className="text-sm text-positive" role="status">{t("success")}</p>
      ) : null}

      <button type="submit" disabled={submitting} className="btn-secondary">
        {submitting ? t("btn_submitting") : t("btn_submit")}
      </button>
    </form>
  )
}

export default ChangePasswordForm
