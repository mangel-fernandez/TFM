"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { api } from "@/lib/api"
import { useAuth } from "@/lib/auth/useAuth"

interface DeleteAccountModalProps {
  isOpen: boolean
  onClose: () => void
}

/**
 * DeleteAccountModal (F-012 R-008.4).
 * - Requiere escribir literalmente "ELIMINAR" (o loc) para habilitar el botón Confirmar.
 * - Al confirmar: DELETE /api/user/account → signOut() → redirect a "/".
 */
export function DeleteAccountModal({ isOpen, onClose }: DeleteAccountModalProps) {
  const t = useTranslations("profile.delete")
  const DELETE_CONFIRM_WORD = t("placeholder")
  const [confirmText, setConfirmText] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { signOut } = useAuth()
  const router = useRouter()

  if (!isOpen) return null

  const canConfirm = confirmText === DELETE_CONFIRM_WORD && !busy

  async function handleConfirm() {
    setBusy(true)
    setError(null)
    try {
      await api.deleteAccount()
    } catch (e) {
      setError(e instanceof Error ? e.message : t("err"))
      setBusy(false)
      return
    }
    // La cuenta ya no existe en el backend en este punto: un fallo de signOut()
    // (sesión huérfana de un usuario ya borrado) no debe bloquear la redirección
    // ni mostrarse como error — mismo patrón defensivo que ResetPasswordForm.
    await signOut().catch(() => { })
    router.push("/")
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
    >
      <div className="card w-full max-w-md p-6 mx-4 shadow-lg">
        <h2 className="text-lg font-semibold text-ink-primary mb-2">{t("title")}</h2>
        <p className="text-sm text-on-surface-variant mb-3">
          {t("desc_1")}
        </p>
        <p className="text-sm text-on-surface-variant mb-3">
          {t("desc_2", { word: DELETE_CONFIRM_WORD })}
        </p>
        <input
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          className="input w-full mb-3"
          aria-label={t("aria", { word: DELETE_CONFIRM_WORD })}
          placeholder={DELETE_CONFIRM_WORD}
        />
        {error ? (
          <p className="text-sm text-error mb-3" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">
            {t("btn_cancel")}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!canConfirm}
            className="btn-danger disabled:opacity-50"
          >
            {busy ? t("btn_busy") : t("btn_idle")}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteAccountModal
