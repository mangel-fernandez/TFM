"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/api"

type AlertType = "price_above" | "price_below" | "change_pct"

interface Props {
  open: boolean
  symbol: string
  currentPrice?: number | null
  onClose: () => void
  onCreated?: () => void
}

const TYPE_LABELS: Record<AlertType, string> = {
  price_above: "Sube por encima de",
  price_below: "Baja por debajo de",
  change_pct: "Variación diaria mayor que",
}

export default function CreateAlertModal({ open, symbol, currentPrice, onClose, onCreated }: Props) {
  const [alertType, setAlertType] = useState<AlertType>("price_above")
  const [threshold, setThreshold] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      setAlertType("price_above")
      setThreshold("")
      setError(null)
    }
  }, [open])

  if (!open) return null

  const handleSubmit = async () => {
    const value = parseFloat(threshold)
    if (!threshold || Number.isNaN(value) || value <= 0) {
      setError("Introduce un valor numérico mayor que 0")
      return
    }
    setLoading(true)
    setError(null)
    try {
      await api.createAlert({ symbol, alert_type: alertType, threshold: value })
      onCreated?.()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al crear la alerta")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="card w-full max-w-md p-8 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-headline-md text-headline-md text-ink-primary" style={{ fontSize: "20px" }}>
            Crear alerta — {symbol}
          </h3>
          <button onClick={onClose} className="text-on-surface-variant hover:text-ink-primary">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {currentPrice != null && (
          <p className="text-on-surface-variant text-sm">
            Precio actual: <span className="data-value-sm">{currentPrice.toLocaleString()}</span>
          </p>
        )}

        <div className="space-y-2">
          {(Object.keys(TYPE_LABELS) as AlertType[]).map((t) => (
            <label key={t} className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="radio"
                name="alert_type"
                value={t}
                checked={alertType === t}
                onChange={() => setAlertType(t)}
              />
              {TYPE_LABELS[t]}
            </label>
          ))}
        </div>

        <div>
          <input
            type="number"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            placeholder={alertType === "change_pct" ? "Umbral en % (ej: 5)" : "Precio umbral"}
            min="0"
            step="any"
            className="input"
            autoFocus
          />
          <p className="text-on-surface-variant text-xs mt-1">
            {alertType === "change_pct"
              ? "Se dispara si la variación diaria supera este porcentaje, al alza o a la baja."
              : "Te avisaremos la próxima vez que consultes tus notificaciones tras cruzar este precio."}
          </p>
        </div>

        {error && <p className="text-error text-sm">{error}</p>}

        <button onClick={handleSubmit} disabled={!threshold || loading} className="btn-primary w-full">
          {loading ? "Creando..." : "Crear alerta"}
        </button>
      </div>
    </div>
  )
}
