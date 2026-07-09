"use client"

import { useState } from "react"
import { MifidBadge } from "@/components/DataBadge"
import { API_BASE } from "@/lib/api"
import SearchBar from "@/components/SearchBar"
import { Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart } from 'recharts'
import { useTranslations } from "next-intl"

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
  const t = useTranslations("headers")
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
      <header className="flex items-start md:items-center justify-between flex-col md:flex-row gap-4">
        <div className="flex items-baseline gap-2 flex-wrap">
          <h1 className="font-headline-md text-headline-md text-ink-primary">{t("lab_title")}</h1>
          <span className="text-on-surface-variant font-body-md text-body-md">{t("lab_subtitle")}</span>
        </div>
        <MifidBadge />
      </header>

      <div className="card p-5 bg-neutral-warn-subtle border-status-gold/20">
        <p className="font-body-md text-on-surface-variant mb-3 text-ink-primary">
          Utiliza modelos estadísticos (Machine Learning XGBoost) sobre los micro-movimientos históricos del activo para calcular conos de probabilidad. El motor traza el P10 (peor escenario) y P90 (mejor escenario) a lo largo del horizonte futuro.
        </p>
        <p className="text-[12px] opacity-80 border-l-2 border-accent-terra pl-3 italic text-on-surface-variant">
          {DISCLAIMER} No supone una predicción del precio futuro garantizada.
        </p>
      </div>

      <section className="card p-6 overflow-visible shadow-sm">
        <h2 className="label-caps mb-4 pb-3 border-b border-divider text-ink-primary">1. Parametriza el Modelo ML</h2>

        <div className="flex flex-col sm:flex-row gap-4 items-start relative z-10">
          <div className="flex-1 w-full max-w-xl">
            <SearchBar onSelectAsset={(t) => setSymbol(t)} />
            <p className="mt-2 text-xs opacity-60 text-on-surface-variant">Buscar ticker o criptoactivo (Ej: AMD, Litecoin...)</p>
          </div>

          <div className="w-full sm:w-48 shrink-0">
            <select
              className="input w-full h-[42px]"
              value={horizon}
              onChange={(e) => setHorizon(Number(e.target.value))}
            >
              <option value={15}>15 días (Corto Plazo)</option>
              <option value={30}>30 días (Medio Plazo)</option>
              <option value={60}>60 días (Tendencia)</option>
              <option value={90}>90 días (Trimestral)</option>
            </select>
          </div>

          <button
            className="btn-primary w-full sm:w-auto h-[42px] px-8 shrink-0 flex items-center justify-center gap-2"
            onClick={runModel}
            disabled={loading || !symbol}
          >
            {loading ? <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span> : <span className="material-symbols-outlined text-[18px]">biotech</span>}
            {loading ? "Entrenando ML..." : "Entrenar ML"}
          </button>
        </div>

        {symbol && (
          <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface-container/60 border border-divider/50 text-sm font-medium">
            Activo objetivo para la Predicción: <span className="text-accent-terra label-caps">{symbol}</span>
          </div>
        )}
      </section>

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

              <div style={{ width: '100%', height: 350 }} className="mt-6">
                <ResponsiveContainer>
                  <ComposedChart data={result.cone.days.map((day, ix) => ({
                    day,
                    p50: result.cone.p50[ix],
                    range: [result.cone.p10[ix], result.cone.p90[ix]]
                  }))}
                    margin={{ top: 20, right: 10, bottom: 0, left: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.4} />
                    <XAxis dataKey="day" tickFormatter={(tick) => `Día ${tick}`} axisLine={false} tickLine={false} tick={{ fontSize: 13, fill: '#666' }} />
                    <YAxis domain={['dataMin - 10', 'dataMax + 10']} tickFormatter={(tick) => `$${tick}`} axisLine={false} tickLine={false} tick={{ fontSize: 13, fill: '#666' }} />
                    <Tooltip content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-paper-base p-4 border border-divider shadow-md rounded-xl">
                            <p className="font-headline-md border-b border-divider pb-2 mb-2">Horizonte: Día {label}</p>
                            <p className="text-sm text-positive font-medium">P90 Optimista: ${Number(payload[0]?.payload?.range?.[1] || 0).toFixed(2)}</p>
                            <p className="text-sm border-l-4 border-ink-primary pl-2 my-2 font-bold opacity-80">P50 Mediana: ${Number(payload[1]?.value || 0).toFixed(2)}</p>
                            <p className="text-sm text-accent-terra font-medium">P10 Pesimista: ${Number(payload[0]?.payload?.range?.[0] || 0).toFixed(2)}</p>
                          </div>
                        )
                      }
                      return null;
                    }} />
                    <Area type="monotone" dataKey="range" stroke="none" fill="#D97757" fillOpacity={0.15} isAnimationActive={true} />
                    <Line type="monotone" dataKey="p50" stroke="#1A1A1A" strokeWidth={3} dot={false} activeDot={{ r: 5, fill: '#1A1A1A', stroke: 'white', strokeWidth: 2 }} isAnimationActive={true} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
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
