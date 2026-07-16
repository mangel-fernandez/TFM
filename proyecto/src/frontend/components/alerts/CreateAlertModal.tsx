"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { useTranslations } from "next-intl"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"

type AlertType = "price_above" | "price_below" | "change_pct"

interface Props {
  open: boolean
  symbol: string
  currentPrice?: number | null
  onClose: () => void
  onCreated?: () => void
}

export default function CreateAlertModal({ open, symbol, currentPrice, onClose, onCreated }: Props) {
  const t = useTranslations("alerts")
  const numberLocale = useNumberLocale()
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
      setError(t("error_num"))
      return
    }
    setLoading(true)
    setError(null)
    try {
      await api.createAlert({ symbol, alert_type: alertType, threshold: value })
      onCreated?.()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error_create"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="card w-full max-w-md p-8 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-headline-md text-headline-md text-ink-primary" style={{ fontSize: "20px" }}>
            {t("title_create", { symbol })}
          </h3>
          <button onClick={onClose} className="text-on-surface-variant hover:text-ink-primary">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {currentPrice != null && (
          <p className="text-on-surface-variant text-sm">
            {t("current_price")} <span className="data-value-sm">{formatNumber(currentPrice, numberLocale)}</span>
          </p>
        )}

        <div className="space-y-2">
          {(["price_above", "price_below", "change_pct"] as AlertType[]).map((typeKey) => (
            <label key={typeKey} className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="radio"
                name="alert_type"
                value={typeKey}
                checked={alertType === typeKey}
                onChange={() => setAlertType(typeKey)}
              />
              {typeKey === "price_above" ? t("price_above") : typeKey === "price_below" ? t("price_below") : t("change_pct")}
            </label>
          ))}
        </div>

        <div>
          <input
            type="number"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            placeholder={alertType === "change_pct" ? t("placeholder_pct") : t("placeholder_val")}
            min="0"
            step="any"
            className="input"
            autoFocus
          />
          <p className="text-on-surface-variant text-xs mt-1">
            {alertType === "change_pct" ? t("desc_pct") : t("desc_val")}
          </p>
        </div>

        {error && <p className="text-error text-sm">{error}</p>}

        <button onClick={handleSubmit} disabled={!threshold || loading} className="btn-primary w-full">
          {loading ? t("btn_creating") : t("btn_create")}
        </button>
      </div>
    </div>
  )
}
