"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import { api } from "@/lib/api"

/**
 * Botón "Descargar mis datos" (F-012 R-008.4).
 * - GET /api/user/export → blob → dispara descarga vía <a download>.
 * - Usa URL.createObjectURL / revokeObjectURL para el blob temporal.
 */
export function ExportDataButton() {
  const t = useTranslations("profile.export")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleExport() {
    setBusy(true)
    setError(null)
    try {
      const res = await api.exportUserData()
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      // Usa el filename del Content-Disposition si viene; si no, uno por defecto.
      const cd = res.headers.get("Content-Disposition") ?? ""
      const match = /filename="?([^";]+)"?/i.exec(cd)
      a.download = match ? match[1] : "portfolio-export.json"
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      // El revoke puede diferirse; lo hacemos inmediatamente aquí.
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e instanceof Error ? e.message : t("err"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleExport}
        disabled={busy}
        className="btn-secondary"
      >
        {busy ? t("btn_busy") : t("btn_idle")}
      </button>
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </>
  )
}

export default ExportDataButton
