"use client"

import { useState } from "react"
import { MifidBadge } from "@/components/DataBadge"
import { API_BASE } from "@/lib/api"

const DISCLAIMER =
  "Los rangos mostrados son el resultado de aplicar un modelo estadístico (XGBoost) sobre los retornos históricos del activo. Representan la dispersión histórica de los retornos, NO una predicción del precio futuro. Los mercados financieros son impredecibles. Este análisis tiene carácter exclusivamente académico y estadístico."

interface DispersionResult {
  last_price: number
  horizon_days: number
  cone: { days: number[]; p10: number[]; p50: number[]; p90: number[] }
  moving_average: { window: number; values: { date: string; value: number }[] }
  benchmark: {
    mean_daily_change_pct: number
    std_daily_change_pct: number
    p10_daily_change_pct: number
    p90_daily_change_pct: number
    max_daily_gain_pct: number
    max_daily_loss_pct: number
  }
  model_stats: {
    training_samples: number
    features: string[]
    mape_cv: number | null
    annualized_volatility_pct: number
  }
}

export default function LabPage() {
  const [symbol, setSymbol] = useState("")
  const [horizon, setHorizon] = useState(30)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState<DispersionResult | null>(null)

  async function runModel() {
    if (!symbol.trim()) return
    setLoading(true)
    setError("")
    setResult(null)

    try {
      const res = await fetch(`${API_BASE}/quant/dispersion/${symbol.toUpperCase()}?horizon=${horizon}`)
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.detail || "Error del modelo")
      }
      const data = await res.json()
      setResult(data)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error desconocido")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="animate-fade-in space-y-8">
      <header>
        <MifidBadge />
        <h1 className="font-display-lg text-display-lg text-ink-primary">Laboratorio Cuantitativo</h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant mt-2">
          Modelo estadístico de dispersión histórica
        </p>
      </header>

      <div className="card p-4 bg-neutral-warn-subtle border-status-gold/20">
        <p className="font-body-md text-body-md text-on-surface-variant">{DISCLAIMER}</p>
      </div>

      <div className="card p-6">
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="label-caps block mb-2">Símbolo</label>
            <input
              type="text"
              className="input"
              placeholder="AAPL, MSFT, TSLA..."
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && runModel()}
            />
          </div>
          <div className="w-32">
            <label className="label-caps block mb-2">Horizonte</label>
            <select
              className="input"
              value={horizon}
              onChange={(e) => setHorizon(Number(e.target.value))}
            >
              <option value={15}>15 días</option>
              <option value={30}>30 días</option>
              <option value={60}>60 días</option>
              <option value={90}>90 días</option>
            </select>
          </div>
          <button
            className="btn-primary h-[42px]"
            onClick={runModel}
            disabled={loading || !symbol.trim()}
          >
            {loading ? (
              <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px] mr-2">biotech</span>
                Ejecutar
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="card p-4 bg-error-container border-error/20">
          <p className="font-body-md text-error">{error}</p>
        </div>
      )}

      {result && (
        <>
          <div className="grid gap-6 md:grid-cols-4">
            <StatCard label="Último precio" value={`$${result.last_price.toFixed(2)}`} />
            <StatCard label="Vol. anualizada" value={`${result.model_stats.annualized_volatility_pct.toFixed(1)}%`} />
            <StatCard label="MAPE (CV)" value={result.model_stats.mape_cv ? `${result.model_stats.mape_cv.toFixed(1)}%` : "N/A"} />
            <StatCard label="MA óptima" value={`${result.moving_average.window} días`} />
          </div>

          <div className="card">
            <div className="card-header">
              <span className="font-headline-md text-headline-md text-ink-primary">
                Cono de dispersión — {horizon} días
              </span>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div>
                  <p className="label-caps">P10 (pesimista)</p>
                  <p className="data-value text-accent-terra">${result.cone.p10[result.cone.p10.length - 1].toFixed(2)}</p>
                </div>
                <div>
                  <p className="label-caps">P50 (mediana)</p>
                  <p className="data-value">${result.cone.p50[result.cone.p50.length - 1].toFixed(2)}</p>
                </div>
                <div>
                  <p className="label-caps">P90 (optimista)</p>
                  <p className="data-value text-positive">${result.cone.p90[result.cone.p90.length - 1].toFixed(2)}</p>
                </div>
              </div>

              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-divider">
                    <th className="label-caps py-2 text-left">Día</th>
                    <th className="label-caps py-2 text-right">P10</th>
                    <th className="label-caps py-2 text-right">P50</th>
                    <th className="label-caps py-2 text-right">P90</th>
                    <th className="label-caps py-2 text-right">Rango</th>
                  </tr>
                </thead>
                <tbody>
                  {result.cone.days.filter((_, i) => i % 5 === 4 || i === 0).map((day, i) => {
                    const idx = result!.cone.days.indexOf(day)
                    return (
                      <tr key={day} className="border-b border-divider/50">
                        <td className="data-value-sm py-2">{day}</td>
                        <td className="data-value-sm py-2 text-right text-accent-terra">${result!.cone.p10[idx].toFixed(2)}</td>
                        <td className="data-value-sm py-2 text-right">${result!.cone.p50[idx].toFixed(2)}</td>
                        <td className="data-value-sm py-2 text-right text-positive">${result!.cone.p90[idx].toFixed(2)}</td>
                        <td className="data-value-sm py-2 text-right text-on-surface-variant">
                          ${(result!.cone.p90[idx] - result!.cone.p10[idx]).toFixed(2)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="font-headline-md text-headline-md text-ink-primary">
                Benchmark — Distribución histórica de retornos
              </span>
            </div>
            <div className="p-6 grid grid-cols-2 md:grid-cols-3 gap-6">
              <BenchCard label="Cambio diario medio" value={`${result.benchmark.mean_daily_change_pct.toFixed(3)}%`} />
              <BenchCard label="Desv. estándar diaria" value={`${result.benchmark.std_daily_change_pct.toFixed(3)}%`} />
              <BenchCard label="P10 diario" value={`${result.benchmark.p10_daily_change_pct.toFixed(3)}%`} />
              <BenchCard label="P90 diario" value={`${result.benchmark.p90_daily_change_pct.toFixed(3)}%`} />
              <BenchCard label="Máx. ganancia" value={`+${result.benchmark.max_daily_gain_pct.toFixed(3)}%`} positive />
              <BenchCard label="Máx. pérdida" value={`${result.benchmark.max_daily_loss_pct.toFixed(3)}%`} negative />
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="label-caps">{label}</p>
      <p className="data-value mt-1">{value}</p>
    </div>
  )
}

function BenchCard({ label, value, positive, negative }: {
  label: string; value: string; positive?: boolean; negative?: boolean
}) {
  const color = positive ? "text-positive" : negative ? "text-accent-terra" : ""
  return (
    <div>
      <p className="label-caps">{label}</p>
      <p className={`data-value mt-1 ${color}`}>{value}</p>
    </div>
  )
}
