"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { api } from "@/lib/api"
import { useAuth } from "@/lib/auth/useAuth"

interface DeleteAccountModalProps {
  isOpen: boolean
  onClose: () => void
}

/**
 * DeleteAccountModal (F-012 R-008.4).
 * - Requiere escribir literalmente "ELIMINAR" para habilitar el botón Confirmar.
 * - Al confirmar: DELETE /api/user/account → signOut() → redirect a "/".
 */
/** Palabra que el usuario debe escribir para confirmar la eliminación. */
const DELETE_CONFIRM_WORD = "ELIMINAR"

export function DeleteAccountModal({ isOpen, onClose }: DeleteAccountModalProps) {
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
      await signOut()
      router.push("/")
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo eliminar la cuenta")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
    >
      <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full mx-4">
        <h2 className="text-lg font-semibold mb-2">Eliminar cuenta</h2>
        <p className="text-sm text-gray-700 mb-3">
          Esta acción es irreversible: se borrarán todos tus datos.
        </p>
        <p className="text-sm text-gray-700 mb-3">
          Para confirmar, escribe ELIMINAR.
        </p>
        <input
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          className="input w-full mb-3"
          aria-label={`Escribe ${DELETE_CONFIRM_WORD} para confirmar`}
          placeholder={DELETE_CONFIRM_WORD}
        />
        {error ? (
          <p className="text-sm text-red-600 mb-3" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!canConfirm}
            className="btn-danger disabled:opacity-50"
          >
            {busy ? "Eliminando…" : "Confirmar"}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteAccountModal
