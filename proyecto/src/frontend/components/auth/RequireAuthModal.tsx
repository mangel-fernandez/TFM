"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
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
  const t = useTranslations("auth.require_modal")
  const pathname = usePathname() ?? "/"
  if (!isOpen) return null

  const safeNext = sanitizeNextUrl(pathname) ?? "/"
  const loginHref = `/login?next=${encodeURIComponent(safeNext)}`

  const copy = contextCopy(context, t)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="require-auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
    >
      <div className="card w-full max-w-md p-6 mx-4 shadow-lg">
        <h2 id="require-auth-modal-title" className="text-lg font-semibold text-ink-primary mb-2">
          {t("title")}
        </h2>
        <p className="text-sm text-on-surface-variant mb-4">{copy}</p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary"
          >
            {t("btn_cancel")}
          </button>
          <Link href={loginHref} className="btn-primary">
            {t("btn_login")}
          </Link>
        </div>
      </div>
    </div>
  )
}

function contextCopy(context: string | undefined, t: ReturnType<typeof useTranslations>): string {
  switch (context) {
    case "save_portfolio":
      return t("context_save_portfolio")
    case "export_pdf":
      return t("context_export_pdf")
    case "create_alert":
      return t("context_create_alert")
    case "generic":
    default:
      return t("context_generic")
  }
}

export default RequireAuthModal
