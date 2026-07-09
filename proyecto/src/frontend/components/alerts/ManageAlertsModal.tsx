"use client"

import { useEffect, useState, useCallback } from "react"
import { api, type AlertOut } from "@/lib/api"

type AlertType = "price_above" | "price_below" | "change_pct"

interface Props {
  open: boolean
  onClose: () => void
  onChanged?: () => void
}

const TICKER_RE = /^[A-Za-z0-9.\-^]{1,20}$/

const TYPE_LABELS: Record<string, string> = {
  price_above: "Sube por encima de",
  price_below: "Baja por debajo de",
  change_pct: "Variación diaria mayor que",
}

export default function ManageAlertsModal({ open, onClose, onChanged }: Props) {
  const [alerts, setAlerts] = useState<AlertOut[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [symbol, setSymbol] = useState("")
  const [alertType, setAlertType] = useState<AlertType>("price_above")
  const [threshold, setThreshold] = useState("")
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.listAlerts()
      setAlerts(data)
    } catch {
      setAlerts([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!open) {
      setSymbol("")
      setThreshold("")
      setAlertType("price_above")
      setError(null)
      return
    }
    load()
  }, [open, load])

  if (!open) return null

  const handleCreate = async () => {
    const cleaned = symbol.trim().toUpperCase()
    const value = parseFloat(threshold)
    if (!TICKER_RE.test(cleaned)) {
      setError("Ticker no válido (letras, números, puntos o guiones, máx. 20 caracteres)")
      return
    }
    if (!threshold || Number.isNaN(value) || value <= 0) {
      setError("Introduce un valor numérico mayor que 0")
      return
    }
    setCreating(true)
    setError(null)
    try {
      await api.createAlert({ symbol: cleaned, alert_type: alertType, threshold: value })
      setSymbol("")
      setThreshold("")
      await load()
      onChanged?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al crear la alerta")
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await api.deleteAlert(id)
      setAlerts((prev) => prev.filter((a) => a.id !== id))
      onChanged?.()
    } catch {
      /* la lista se recargará en el próximo open */
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="card w-full max-w-lg p-8 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-headline-md text-headline-md text-ink-primary" style={{ fontSize: "20px" }}>
            Gestionar alertas
          </h3>
          <button onClick={onClose} className="text-on-surface-variant hover:text-ink-primary">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="space-y-2 border-b border-divider pb-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              placeholder="Ticker (ej: AAPL)"
              className="input flex-1"
            />
            <select
              value={alertType}
              onChange={(e) => setAlertType(e.target.value as AlertType)}
              className="input w-auto"
              aria-label="Tipo de alerta"
            >
              {Object.entries(TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <input
              type="number"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              placeholder="Umbral"
              min="0"
              step="any"
              className="input w-28"
            />
          </div>
          {error && <p className="text-error text-sm">{error}</p>}
          <button
            onClick={handleCreate}
            disabled={!symbol || !threshold || creating}
            className="btn-secondary text-sm"
          >
            {creating ? "Creando..." : "+ Nueva alerta"}
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto space-y-2">
          {loading ? (
            <p className="text-on-surface-variant text-sm text-center py-4">Cargando...</p>
          ) : alerts.length === 0 ? (
            <p className="text-on-surface-variant text-sm text-center py-4">
              No tienes alertas creadas. Máximo 10.
            </p>
          ) : (
            alerts.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2 rounded p-2 hover:bg-surface-container">
                <div className="min-w-0">
                  <p className="text-sm text-ink-primary font-medium">
                    {a.symbol}{" "}
                    <span className="text-on-surface-variant font-normal">
                      {TYPE_LABELS[a.alert_type] || a.alert_type} {a.threshold}
                      {a.alert_type === "change_pct" ? "%" : ""}
                    </span>
                  </p>
                  <p className="text-on-surface-variant text-xs">
                    {a.triggered_at
                      ? `Disparada el ${new Date(a.triggered_at).toLocaleDateString()}`
                      : "Activa — pendiente"}
                  </p>
                </div>
                <button
                  aria-label={`Eliminar alerta ${a.symbol}`}
                  onClick={() => handleDelete(a.id)}
                  className="text-on-surface-variant hover:text-error shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
