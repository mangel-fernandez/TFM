"use client"

import { useState } from "react"
import { api, type RiskResponse } from "@/lib/api"
import SearchBar from "@/components/SearchBar"
import { MifidBadge } from "@/components/DataBadge"
import { useTranslations } from "next-intl"

export default function RiskPage() {
  const t = useTranslations("headers")
  const [holdings, setHoldings] = useState<{ ticker: string; weight: string }[]>([])
  const [result, setResult] = useState<RiskResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const updateWeight = (t: string, w: string) => {
    setHoldings(prev => prev.map(h => h.ticker === t ? { ...h, weight: w } : h))
  }

  const removeHolding = (t: string) => {
    setHoldings((prev) => prev.filter((h) => h.ticker !== t))
  }

  const analyze = async () => {
    if (holdings.length === 0) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const payload = holdings.map((h) => ({
        ticker: h.ticker,
        weight: parseFloat(h.weight),
      }))
      const data = await api.riskAnalyze(payload)
      setResult(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al analizar riesgos")
    } finally {
      setLoading(false)
    }
  }

  const maxCorr = result
    ? Math.max(...result.correlation_matrix.map((c) => Math.abs(c.correlation)), 0)
    : 0

  return (
    <div className="animate-fade-in space-y-8">
      <header className="flex items-start md:items-center justify-between flex-col md:flex-row gap-4">
        <div className="flex items-baseline gap-2 flex-wrap">
          <h1 className="font-headline-md text-headline-md text-ink-primary">{t("risk_title")}</h1>
          <span className="text-on-surface-variant font-body-md text-body-md">{t("risk_subtitle")}</span>
        </div>
        <MifidBadge />
      </header>

      <div className="card p-5 bg-neutral-warn-subtle border-status-gold/20">
        <p className="font-body-md text-on-surface-variant text-ink-primary">
          Construye un portfolio teórico o replica el tuyo para someterlo a un escaneo algorítmico de rayos X. Calculamos la concentración de HHI, la correlación matemática histórica entre tus activos y tu riesgo de hundimiento por culpa de una excesiva exposición a un único sector.
        </p>
      </div>

      <section className="card p-6 overflow-visible shadow-sm">
        <h2 className="label-caps mb-4 pb-3 border-b border-divider text-ink-primary">1. Selecciona Activos y Asigna Pesos (%)</h2>

        <div className="flex flex-col sm:flex-row gap-4 items-start relative z-10">
          <div className="flex-1 w-full max-w-xl">
            <SearchBar onSelectAsset={(t) => { if (!holdings.find(h => h.ticker === t)) setHoldings(prev => [...prev, { ticker: t, weight: "20" }]) }} />
            <p className="mt-2 text-xs opacity-60 text-on-surface-variant">Busca por nombre de empresa (Ej: Nvidia, Apple) e inyecta el 20%.</p>
          </div>

          <button
            className="btn-primary w-full sm:w-auto h-[42px] px-8 shrink-0 flex items-center justify-center gap-2"
            onClick={analyze}
            disabled={holdings.length === 0 || loading || Math.abs(100 - holdings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0)) > 0.1}
          >
            {loading ? <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span> : <span className="material-symbols-outlined text-[18px]">query_stats</span>}
            {loading ? "Analizando..." : "Ejecutar Motor"}
          </button>
        </div>

        {holdings.length > 0 && (
          <div className="mt-6 flex flex-col gap-3 relative z-0 p-4 rounded-xl bg-surface-container/60 border border-divider/50">
            <span className="label-caps opacity-60">Activos en custodia:</span>
            {holdings.map((h) => (
              <div key={h.ticker} className="flex items-center justify-between rounded-md bg-paper-base border border-divider/50 px-4 py-2 text-sm">
                <span className="data-value-sm font-medium text-ink-primary">{h.ticker}</span>
                <div className="flex items-center gap-3">
                  <div className="flex items-center">
                    <input
                      type="number"
                      className="input w-24 h-[36px] text-right font-medium mr-2"
                      value={h.weight}
                      onChange={(e) => updateWeight(h.ticker, e.target.value)}
                    />
                    <span className="text-on-surface-variant font-medium text-xs">%</span>
                  </div>
                  <button onClick={() => removeHolding(h.ticker)} className="text-error opacity-60 hover:opacity-100 flex items-center p-1.5 rounded hover:bg-error/10 transition-colors">
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {holdings.length > 0 && Math.abs(100 - holdings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0)) > 0.1 && (
          <div className="mt-6 flex justify-end">
            <p className="text-xs text-signal-error font-medium bg-error/10 px-3 py-1.5 rounded inline-block shadow-sm">
              ⚠️ La suma de los pesos de la cartera debe ser exactamente 100% (Actual: {holdings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0)}%)
            </p>
          </div>
        )}
      </section>

      {
        error && (
          <div className="rounded border border-error/40 bg-negative-subtle px-4 py-3 font-body-md text-body-md text-error">
            {error}
          </div>
        )
      }

      {
        result && (
          <>
            <section className="card p-5">
              <h2 className="mb-4 label-caps">Resumen</h2>
              <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">{result.summary}</p>
            </section>

            <div className="grid gap-6 md:grid-cols-3">
              {[
                { label: "HHI", value: result.hhi.toFixed(4) },
                { label: "Top holding", value: `${result.top_holding_pct}%` },
                { label: "Sectores", value: String(result.num_sectors) },
              ].map((m) => (
                <div key={m.label} className="card p-5 text-center">
                  <p className="label-caps">{m.label}</p>
                  <p className="mt-2 data-value text-2xl">{m.value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <section className="card p-5">
                <h2 className="mb-4 label-caps">Exposición sectorial</h2>
                <div className="space-y-3">
                  {result.sector_exposure.map((s) => (
                    <div key={s.sector}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-on-surface-variant">{s.sector}</span>
                        <span className="data-value-sm">{s.exposure_pct}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
                        <div
                          className="h-full rounded-full bg-accent-terra transition-all duration-500"
                          style={{ width: `${s.exposure_pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card p-5">
                <h2 className="mb-4 label-caps">Correlaciones</h2>
                {result.correlation_matrix.length === 0 ? (
                  <p className="text-xs text-on-surface-variant">No hay suficientes datos históricos.</p>
                ) : (
                  <div className="space-y-2">
                    {result.correlation_matrix.map((c) => {
                      const intensity = Math.abs(c.correlation) / Math.max(maxCorr, 0.01)
                      const isPositive = c.correlation >= 0
                      return (
                        <div
                          key={`${c.asset_1}-${c.asset_2}`}
                          className="flex items-center justify-between rounded px-3 py-2 text-xs transition-colors"
                          style={{
                            backgroundColor: isPositive
                              ? `rgba(46, 125, 50, ${0.08 + intensity * 0.15})`
                              : `rgba(217, 119, 87, ${0.08 + intensity * 0.15})`,
                          }}
                        >
                          <span className="font-medium text-on-surface">
                            {c.asset_1} / {c.asset_2}
                          </span>
                          <span className={isPositive ? "metric-up" : "metric-down"}>
                            {c.correlation.toFixed(2)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>
            </div>
          </>
        )
      }
    </div >
  )
}
