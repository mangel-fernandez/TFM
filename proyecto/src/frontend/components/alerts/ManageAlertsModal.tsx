"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { api, type AlertOut, type AssetResult } from "@/lib/api"
import { useTranslations } from "next-intl"

type AlertType = "price_above" | "price_below" | "change_pct"

interface Props {
  open: boolean
  onClose: () => void
  onChanged?: () => void
}

export default function ManageAlertsModal({ open, onClose, onChanged }: Props) {
  const t = useTranslations("alerts")
  const [alerts, setAlerts] = useState<AlertOut[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Búsqueda por nombre/ticker (en vez de texto libre): evita crear alertas
  // para símbolos con typos que Finnhub nunca resuelve (ej. "APPL").
  const [symbolQuery, setSymbolQuery] = useState("")
  const [symbolResults, setSymbolResults] = useState<AssetResult[]>([])
  const [selectedAsset, setSelectedAsset] = useState<AssetResult | null>(null)
  const [searching, setSearching] = useState(false)
  const seqRef = useRef(0)

  const [alertType, setAlertType] = useState<AlertType>("price_above")
  const [threshold, setThreshold] = useState("")
  const [creating, setCreating] = useState(false)
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set())
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const resetForm = useCallback(() => {
    setSymbolQuery("")
    setSymbolResults([])
    setSelectedAsset(null)
    setThreshold("")
    setAlertType("price_above")
    setError(null)
  }, [])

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
      resetForm()
      setDeleteError(null)
      setDeletingIds(new Set())
      return
    }
    load()
  }, [open, load, resetForm])

  // Búsqueda debounced con guarda de respuestas fuera de orden (mismo patrón
  // que AddAssetModal/GlobalSearch): si el usuario sigue escribiendo, la
  // respuesta lenta de una búsqueda anterior no debe pisar la más reciente.
  useEffect(() => {
    if (selectedAsset || symbolQuery.trim().length < 2) {
      setSymbolResults([])
      return
    }
    const seq = ++seqRef.current
    setSearching(true)
    const timer = setTimeout(() => {
      api.searchAssets(symbolQuery)
        .then((data) => {
          if (seqRef.current !== seq) return
          setSymbolResults(data.results)
        })
        .catch(() => {
          if (seqRef.current !== seq) return
          setSymbolResults([])
        })
        .finally(() => {
          if (seqRef.current === seq) setSearching(false)
        })
    }, 300)
    return () => clearTimeout(timer)
  }, [symbolQuery, selectedAsset])

  if (!open) return null

  const handleCreate = async () => {
    if (!selectedAsset) {
      setError(t("error_select"))
      return
    }
    const value = parseFloat(threshold)
    if (!threshold || Number.isNaN(value) || value <= 0) {
      setError(t("error_num"))
      return
    }
    const cleaned = selectedAsset.ticker
    setCreating(true)
    setError(null)
    try {
      await api.createAlert({ symbol: cleaned, alert_type: alertType, threshold: value })
      resetForm()
      await load()
      onChanged?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error_create"))
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (id: string) => {
    setDeleteError(null)
    setDeletingIds((prev) => new Set(prev).add(id))
    try {
      await api.deleteAlert(id)
      setAlerts((prev) => prev.filter((a) => a.id !== id))
      onChanged?.()
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : t("error_delete"))
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="card w-full max-w-lg p-8 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-headline-md text-headline-md text-ink-primary flex items-center gap-2" style={{ fontSize: "20px" }}>
            <span className="material-symbols-outlined text-accent-terra text-[22px]">notifications_active</span>
            {t("title_manage")}
          </h3>
          <button onClick={onClose} className="text-on-surface-variant hover:text-ink-primary">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="space-y-2 border-b border-divider pb-4">
          {!selectedAsset ? (
            <div className="relative">
              <input
                type="text"
                value={symbolQuery}
                onChange={(e) => setSymbolQuery(e.target.value)}
                placeholder={t("search_placeholder")}
                className="input w-full"
              />
              {symbolQuery.trim().length >= 2 && (
                <div className="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto bg-surface-container rounded-lg shadow-lg border border-divider">
                  {searching ? (
                    <p className="text-on-surface-variant text-sm p-3">{t("search_searching")}</p>
                  ) : symbolResults.length === 0 ? (
                    <p className="text-on-surface-variant text-sm p-3">{t("search_empty")}</p>
                  ) : (
                    symbolResults.map((r) => (
                      <button
                        key={r.ticker}
                        onClick={() => { setSelectedAsset(r); setSymbolResults([]) }}
                        className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-surface-container-high transition-colors"
                      >
                        <span className="text-sm text-ink-primary">{r.name}</span>
                        <span className="label-caps text-on-surface-variant ml-2 shrink-0">{r.ticker}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 p-2 bg-surface-container rounded">
              <span className="text-sm text-ink-primary font-medium">{selectedAsset.name}</span>
              <span className="label-caps text-on-surface-variant">{selectedAsset.ticker}</span>
              <button
                onClick={() => { setSelectedAsset(null); setSymbolQuery("") }}
                className="ml-auto text-xs text-accent-terra hover:underline"
              >
                {t("search_change")}
              </button>
            </div>
          )}

          <div className="flex gap-2">
            <select
              value={alertType}
              onChange={(e) => setAlertType(e.target.value as AlertType)}
              className="input flex-1"
              aria-label="Tipo de alerta"
            >
              {(["price_above", "price_below", "change_pct"] as const).map((value) => (
                <option key={value} value={value}>
                  {value === "price_above" ? t("price_above") : value === "price_below" ? t("price_below") : t("change_pct")}
                </option>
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
            disabled={!selectedAsset || !threshold || creating}
            className="btn-secondary text-sm"
          >
            {creating ? t("btn_creating") : t("btn_new")}
          </button>
        </div>

        {deleteError && <p className="text-error text-sm">{deleteError}</p>}

        <div className="max-h-72 overflow-y-auto space-y-2">
          {loading ? (
            <p className="text-on-surface-variant text-sm text-center py-4">{t("list_loading")}</p>
          ) : alerts.length === 0 ? (
            <p className="text-on-surface-variant text-sm text-center py-4">
              {t("list_empty")}
            </p>
          ) : (
            alerts.map((a) => {
              const isDeleting = deletingIds.has(a.id)
              return (
                <div key={a.id} className="flex items-center justify-between gap-2 rounded p-2 hover:bg-surface-container">
                  <div className="min-w-0">
                    <p className="text-sm text-ink-primary font-medium">
                      {a.symbol}{" "}
                      <span className="text-on-surface-variant font-normal">
                        {a.alert_type === "price_above" ? t("price_above") : a.alert_type === "price_below" ? t("price_below") : a.alert_type === "change_pct" ? t("change_pct") : a.alert_type} {a.threshold}
                        {a.alert_type === "change_pct" ? "%" : ""}
                      </span>
                    </p>
                    <p className="text-on-surface-variant text-xs">
                      {a.triggered_at
                        ? t("triggered_on", { date: new Date(a.triggered_at).toLocaleDateString() })
                        : t("active_pending")}
                    </p>
                  </div>
                  <button
                    aria-label={`Eliminar alerta ${a.symbol}`}
                    onClick={() => handleDelete(a.id)}
                    disabled={isDeleting}
                    className="text-on-surface-variant hover:text-error shrink-0 disabled:opacity-50"
                  >
                    <span className={`material-symbols-outlined text-[18px] ${isDeleting ? "animate-spin" : ""}`}>
                      {isDeleting ? "progress_activity" : "delete"}
                    </span>
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
