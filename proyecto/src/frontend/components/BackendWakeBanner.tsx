"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { API_BASE } from "@/lib/api"

// No se muestra si el backend ya está despierto y responde rápido — solo
// aparece cuando el ping tarda más de esto (indicio real de cold-start de
// Render en el plan gratuito, no del arranque normal de la página).
const SHOW_DELAY_MS = 1500
const RETRY_INTERVAL_MS = 5000

export default function BackendWakeBanner() {
  const t = useTranslations("backend_wake")
  const [visible, setVisible] = useState(false)
  const resolvedRef = useRef(false)

  useEffect(() => {
    let cancelled = false
    const showTimer = setTimeout(() => {
      if (!cancelled && !resolvedRef.current) setVisible(true)
    }, SHOW_DELAY_MS)

    // Ping propio con fetch directo (no fetchApi): no se toca la lógica de
    // reintentos compartida por el resto de la app, para no arriesgar nada
    // de lo que ya funciona.
    async function ping() {
      while (!cancelled && !resolvedRef.current) {
        try {
          const res = await fetch(`${API_BASE}/health`)
          if (res.ok) {
            resolvedRef.current = true
            break
          }
        } catch {
          // Servidor iniciando o red caída — se reintenta.
        }
        if (!resolvedRef.current) {
          await new Promise((r) => setTimeout(r, RETRY_INTERVAL_MS))
        }
      }
      if (!cancelled) setVisible(false)
    }

    ping()

    return () => {
      cancelled = true
      clearTimeout(showTimer)
    }
  }, [])

  if (!visible) return null

  return (
    <div
      role="status"
      className="fixed top-0 inset-x-0 z-[100] flex items-center justify-center gap-2 border-b border-status-gold/30 bg-status-gold/15 py-2 text-xs font-medium text-ink-primary backdrop-blur-sm"
    >
      <span className="material-symbols-outlined animate-spin text-[14px]" style={{ animationDuration: "1.2s" }}>
        progress_activity
      </span>
      {t("message")}
    </div>
  )
}
