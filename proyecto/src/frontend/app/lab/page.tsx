"use client"

import { useState } from "react"
import { MifidBadge } from "@/components/DataBadge"
import { API_BASE } from "@/lib/api"
import SearchBar from "@/components/SearchBar"
import { Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart } from 'recharts'
import { useTranslations } from "next-intl"
import { useAuth } from "@/lib/auth"
import Link from "next/link"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"
import { useCurrency } from "@/components/providers/CurrencyProvider"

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
  const { user } = useAuth()
  const { currencySymbol, formatCurrency } = useCurrency()
  const numberLocale = useNumberLocale()
  const t = useTranslations("headers")
  const l = useTranslations("lab")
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
        throw new Error(data.detail || l("error_model"))
      }
      const data = await res.json()
      setResult(data)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : l("error_unknown"))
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

      {!user ? (
        <div className="card p-12 flex flex-col items-center justify-center text-center space-y-4 border-status-gold/20 border-2 bg-surface-container mt-6">
          <span className="material-symbols-outlined text-[48px] text-status-gold mb-2">query_stats</span>
          <h2 className="font-headline-md text-xl text-ink-primary">Laboratorio Cuantitativo Premium</h2>
          <p className="text-on-surface-variant max-w-lg mb-4 text-sm leading-relaxed">
            El acceso al modelo estadístico matemático y predicción de dispersión estocástica <strong className="text-ink-primary">(XGBoost Ensemble Pipeline)</strong> es una funcionalidad computacional sofisticada reservada para miembros. Crea tu cuenta ahora para proyectar múltiples horizontes temporales en la nube.
          </p>
          <Link href="/signup" className="btn-primary px-8 h-[44px] flex items-center justify-center shadow-md transition-transform hover:scale-105">
            Desbloquear Laboratorio
          </Link>
        </div>
      ) : (
        <>
          <div className="card p-5 bg-neutral-warn-subtle border-status-gold/20">
            <p className="font-body-md text-on-surface-variant mb-3 text-ink-primary">
              {l("description")}
            </p>
            <p className="text-[12px] opacity-80 border-l-2 border-accent-terra pl-3 italic text-on-surface-variant">
              {DISCLAIMER} {l("disclaimer")}
            </p>
          </div>

          <section className="card p-6 overflow-visible shadow-sm">
            <h2 className="label-caps mb-4 pb-3 border-b border-divider text-ink-primary">{l("step_1")}</h2>

            <div className="flex flex-col sm:flex-row gap-4 items-start relative z-10">
              <div className="flex-1 w-full max-w-xl">
                <SearchBar onSelectAsset={(t) => setSymbol(t)} />
                <p className="mt-2 text-xs opacity-60 text-on-surface-variant">{l("search_hint")}</p>
              </div>

              <div className="w-full sm:w-48 shrink-0">
                <select
                  className="input w-full h-[42px]"
                  value={horizon}
                  onChange={(e) => setHorizon(Number(e.target.value))}
                >
                  <option value={15}>{l("horizon_15")}</option>
                  <option value={30}>{l("horizon_30")}</option>
                  <option value={60}>{l("horizon_60")}</option>
                  <option value={90}>{l("horizon_90")}</option>
                </select>
              </div>

              <button
                className="btn-primary w-full sm:w-auto h-[42px] px-8 shrink-0 flex items-center justify-center gap-2"
                onClick={runModel}
                disabled={loading || !symbol}
              >
                {loading ? <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span> : <span className="material-symbols-outlined text-[18px]">biotech</span>}
                {loading ? l("train_running") : l("train_btn")}
              </button>
            </div>

            {symbol && (
              <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface-container/60 border border-divider/50 text-sm font-medium">
                {l("target_asset")} <span className="text-accent-terra label-caps">{symbol}</span>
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
                <StatCard label="Último precio" value={`${currencySymbol}${formatNumber(result.last_price, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
                <StatCard label="Vol. anualizada" value={`${formatNumber(result.model_stats.annualized_volatility_pct, numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`} />
                <StatCard label="MAPE (CV)" value={result.model_stats.mape_cv != null ? `${formatNumber(result.model_stats.mape_cv, numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : "N/A"} />
                <StatCard label="MA óptima" value={`${result.moving_average.window} días`} />
              </div>

              <div className="card">
                <div className="card-header">
                  <span className="font-headline-md text-headline-md text-ink-primary">
                    {l("cone_title", { horizon })}
                  </span>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div>
                      <p className="label-caps">P10 (pesimista)</p>
                      <p className="data-value text-accent-terra">{currencySymbol}{formatNumber(result.cone.p10[result.cone.p10.length - 1], numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    </div>
                    <div>
                      <p className="label-caps">P50 (mediana)</p>
                      <p className="data-value">{currencySymbol}{formatNumber(result.cone.p50[result.cone.p50.length - 1], numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    </div>
                    <div>
                      <p className="label-caps">P90 (optimista)</p>
                      <p className="data-value text-positive">{currencySymbol}{formatNumber(result.cone.p90[result.cone.p90.length - 1], numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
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
                        <YAxis
                          domain={['dataMin - 10', 'dataMax + 10']}
                          tickFormatter={(tick) => tick}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 13, fill: '#666' }}
                          label={{ value: currencySymbol, position: 'top', offset: 10, fill: "#D97757", fontSize: 13, fontWeight: "bold" }}
                        />
                        <Tooltip content={({ active, payload, label }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-paper-base p-4 border border-divider shadow-md rounded-xl">
                                <p className="font-headline-md border-b border-divider pb-2 mb-2">Horizonte: Día {label}</p>
                                <p className="text-sm text-positive font-medium">P90 Optimista: {formatCurrency(Number(payload[0]?.payload?.range?.[1] || 0), 2)}</p>
                                <p className="text-sm border-l-4 border-ink-primary pl-2 my-2 font-bold opacity-80">P50 Mediana: {formatCurrency(Number(payload[1]?.value || 0), 2)}</p>
                                <p className="text-sm text-accent-terra font-medium">P10 Pesimista: {formatCurrency(Number(payload[0]?.payload?.range?.[0] || 0), 2)}</p>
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
                  <BenchCard label="Cambio diario medio" value={`${formatNumber(result.benchmark.mean_daily_change_pct, numberLocale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%`} />
                  <BenchCard label="Desv. estándar diaria" value={`${formatNumber(result.benchmark.std_daily_change_pct, numberLocale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%`} />
                  <BenchCard label="P10 diario" value={`${formatNumber(result.benchmark.p10_daily_change_pct, numberLocale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%`} />
                  <BenchCard label="P90 diario" value={`${formatNumber(result.benchmark.p90_daily_change_pct, numberLocale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%`} />
                  <BenchCard label="Máx. ganancia" value={`+${formatNumber(result.benchmark.max_daily_gain_pct, numberLocale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%`} positive />
                  <BenchCard label="Máx. pérdida" value={`${formatNumber(result.benchmark.max_daily_loss_pct, numberLocale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%`} negative />
                </div>
              </div>

              <div className="card p-5">
                <h2 className="mb-3 label-caps">{l("lab_why_title")}</h2>
                <div className="space-y-3 text-sm leading-relaxed text-on-surface-variant">
                  <p>{l("lab_why_p1")}</p>
                  <p>{l("lab_why_p2")}</p>

                  <div>
                    <h3 className="mb-1 font-semibold text-ink-primary">{l("lab_why_risk_title")}</h3>
                    <div className="mt-2">
                      <p className="font-medium text-ink-primary">{l("lab_why_scenario1_title")}</p>
                      <p className="mt-1">{l("lab_why_scenario1_intro")}</p>
                      <ul className="mt-2 list-inside list-disc space-y-1.5">
                        <li><strong className="text-ink-primary">{l("lab_why_scenario1_p10_title")}:</strong> {l("lab_why_scenario1_p10_body")}</li>
                        <li><strong className="text-ink-primary">{l("lab_why_scenario1_p90_title")}:</strong> {l("lab_why_scenario1_p90_body")}</li>
                      </ul>
                    </div>
                    <div className="mt-3">
                      <p className="font-medium text-ink-primary">{l("lab_why_scenario2_title")}</p>
                      <p className="mt-1">{l("lab_why_scenario2_body")}</p>
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-1 font-semibold text-ink-primary">{l("lab_why_compliance_title")}</h3>
                    <p>{l("lab_why_compliance_intro")}</p>
                    <ul className="mt-2 list-inside list-disc space-y-1.5">
                      <li><strong className="text-ink-primary">{l("lab_why_scenario3_title")}:</strong> {l("lab_why_scenario3_body")}</li>
                      <li><strong className="text-ink-primary">{l("lab_why_scenario4_title")}:</strong> {l("lab_why_scenario4_body")}</li>
                    </ul>
                  </div>

                  <p>{l("lab_why_summary")}</p>
                </div>
              </div>
            </>
          )}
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
