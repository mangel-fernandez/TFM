"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { sanitizeNextUrl } from "@/lib/auth-redirect"

interface RequireAuthModalProps {
  isOpen: boolean
  context?: string
  onClose?: () => void
}

/**
 * Modal contextual "Debes iniciar sesión..." (F-012 R-009.1/.5).
 *
 * - `isOpen=false` → no renderiza nada.
 * - `context` controla el copy contextual (ej: "save_portfolio" muestra
 *   mensaje relacionado con guardar cartera).
 * - El link "Iniciar sesión" apunta a `/login?next=<pathname>` sanitizado
 *   (anti open-redirect); si el pathname no es interno, cae a "/".
 */
export function RequireAuthModal({ isOpen, context, onClose }: RequireAuthModalProps) {
  const pathname = usePathname() ?? "/"
  if (!isOpen) return null

  const safeNext = sanitizeNextUrl(pathname) ?? "/"
  const loginHref = `/login?next=${encodeURIComponent(safeNext)}`

  const copy = contextCopy(context)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="require-auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
    >
      <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full mx-4">
        <h2 id="require-auth-modal-title" className="text-lg font-semibold mb-2">
          Inicia sesión para continuar
        </h2>
        <p className="text-sm text-gray-700 mb-4">{copy}</p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary"
          >
            Cancelar
          </button>
          <Link href={loginHref} className="btn-primary">
            Iniciar sesión
          </Link>
        </div>
      </div>
    </div>
  )
}

function contextCopy(context?: string): string {
  switch (context) {
    case "save_portfolio":
      return "Para guardar tu cartera necesitas una cuenta gratuita."
    case "export_pdf":
      return "Para exportar el informe en PDF necesitas iniciar sesión."
    case "create_alert":
      return "Para crear alertas de precio necesitas una cuenta gratuita."
    case "generic":
    default:
      return "Necesitas iniciar sesión para acceder a esta funcionalidad."
  }
}

export default RequireAuthModal
