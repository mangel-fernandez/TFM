"use client"

import { useState } from "react"
import { api, type RiskResponse } from "@/lib/api"
import SearchBar from "@/components/SearchBar"
import { MifidBadge } from "@/components/DataBadge"
import { useTranslations } from "next-intl"
import { useAuth } from "@/lib/auth"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"
import Link from "next/link"
import { useCurrency } from "@/components/providers/CurrencyProvider"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts"
import {
  buildCorrelationLookup, getCorrelationValue,
  computeAverageCorrelation, findExtremeCorrelationPairs,
} from "@/lib/risk-correlation"

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316"]

export default function RiskPage() {
  const { user } = useAuth()
  const t = useTranslations("headers")
  const r = useTranslations("risk")
  const numberLocale = useNumberLocale()
  const { formatCurrency } = useCurrency()
  const [holdings, setHoldings] = useState<{ ticker: string; name?: string; weight: string; price?: number | null; change_pct?: number | null; type?: string; currency?: string | null }[]>([])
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
  const avgCorr = result ? computeAverageCorrelation(result.correlation_matrix) : null
  const { highest: highestCorr, lowest: lowestCorr } = result
    ? findExtremeCorrelationPairs(result.correlation_matrix)
    : { highest: null, lowest: null }

  return (
    <div className="animate-fade-in space-y-8">
      <header className="flex items-start md:items-center justify-between flex-col md:flex-row gap-4">
        <div className="flex items-baseline gap-2 flex-wrap">
          <h1 className="font-headline-md text-headline-md text-ink-primary">{t("risk_title")}</h1>
          <span className="text-on-surface-variant font-body-md text-body-md">{t("risk_subtitle")}</span>
        </div>
        <MifidBadge />
      </header>

      {!user ? (
        <div className="card p-12 flex flex-col items-center justify-center text-center space-y-4 border-status-gold/20 border-2 bg-surface-container mt-6">
          <span className="material-symbols-outlined text-[48px] text-status-gold mb-2">lock</span>
          <h2 className="font-headline-md text-xl text-ink-primary">Análisis de Riesgo Premium</h2>
          <p className="text-on-surface-variant max-w-lg mb-4 text-sm leading-relaxed">
            El escaneo algorítmico de rayos X, incluyendo la concentración de HHI, el riesgo sectorial y las <strong className="text-ink-primary">correlaciones matemáticas directas entre activos</strong>, es un motor de análisis avanzado reservado para miembros registrados. Únete para proteger tu capital.
          </p>
          <Link href="/signup" className="btn-primary px-8 h-[44px] flex items-center justify-center shadow-md transition-transform hover:scale-105">
            Desbloquear Simulador de Riesgos
          </Link>
        </div>
      ) : (
        <>
          <div className="card p-5 bg-neutral-warn-subtle border-status-gold/20">
            <p className="font-body-md text-on-surface-variant text-ink-primary">
              {r("description")}
            </p>
          </div>

          <section className="card p-6 overflow-visible shadow-sm">
            <h2 className="label-caps mb-4 pb-3 border-b border-divider text-ink-primary">{r("select")}</h2>

            <div className="flex flex-col sm:flex-row gap-4 items-start relative z-10">
              <div className="flex-1 w-full max-w-xl">
                <SearchBar onSelectAsset={(t, n, asset) => { if (!holdings.find(h => h.ticker === t)) setHoldings(prev => [...prev, { ticker: t, name: n, weight: "20", price: asset?.price, change_pct: asset?.change_pct, type: asset?.type, currency: asset?.currency }]) }} />
                <p className="mt-2 text-xs opacity-60 text-on-surface-variant">{r("hint")}</p>
              </div>

              <button
                className="btn-primary w-full sm:w-auto h-[42px] px-8 shrink-0 flex items-center justify-center gap-2"
                onClick={analyze}
                disabled={holdings.length === 0 || loading || Math.abs(100 - holdings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0)) > 0.1}
              >
                {loading ? <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span> : <span className="material-symbols-outlined text-[18px]">query_stats</span>}
                {loading ? r("calculating") : r("launch")}
              </button>
            </div>

            {holdings.length > 0 && (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Cuadro de Custodias */}
                <div className="md:col-span-2 flex flex-col gap-3 relative z-0 p-4 rounded-xl bg-surface-container/60 border border-divider/50">
                  <span className="label-caps opacity-60 flex items-center justify-between">
                    {r("holdings")}
                    <span className="text-[10px] font-bold text-ink-primary">{formatNumber(holdings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0), numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</span>
                  </span>
                  {holdings.map((h) => (
                    <div key={h.ticker} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md bg-paper-base border border-divider/50 px-4 py-3 text-sm transition-colors hover:border-outline-variant">
                      <div className="min-w-0 flex-1 flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                        <div className="w-16 md:w-20 shrink-0">
                          <span className="data-value-sm font-bold text-ink-primary tabular-nums block truncate">{h.ticker}</span>
                          {h.type && <span className="label-caps opacity-60 text-[10px] block truncate">{h.type}</span>}
                        </div>
                        <div className="flex-1 min-w-0 pr-2">
                          {h.name && <span className="text-[12px] font-medium text-on-surface-variant truncate block">{h.name}</span>}
                        </div>
                        {h.price != null && (
                          <div className="text-left md:text-right shrink-0">
                            <div className="data-value-sm tabular-nums text-ink-primary">{formatCurrency(h.price, 2)}</div>
                            <div className={`text-[11px] font-medium tabular-nums ${h.change_pct != null && h.change_pct >= 0 ? "text-positive" : "text-accent-terra"}`}>
                              {h.change_pct != null ? `${h.change_pct >= 0 ? "+" : ""}${formatNumber(h.change_pct, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%` : ""}
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0 sm:ml-auto">
                        <div className="flex items-center bg-surface-container-high rounded-md p-0.5">
                          <input
                            type="number"
                            className="input w-[64px] h-[34px] text-right font-medium px-2 border-transparent bg-transparent"
                            value={h.weight}
                            onChange={(e) => updateWeight(h.ticker, e.target.value)}
                          />
                          <span className="text-on-surface-variant font-bold text-xs px-2 opacity-70">%</span>
                        </div>
                        <button onClick={() => removeHolding(h.ticker)} className="text-error opacity-60 hover:opacity-100 flex items-center p-1.5 rounded-md hover:bg-error/10 transition-colors">
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Gráfico Angular de Composición */}
                <div className="flex flex-col items-center justify-center p-4 rounded-xl border border-divider/50 relative bg-paper-base shadow-sm">
                  <h3 className="label-caps self-start mb-2 opacity-60">Composición</h3>
                  <div className="w-full h-48 md:h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={holdings.map(h => ({
                            name: h.name ? `${h.ticker} - ${h.name}` : h.ticker,
                            value: parseFloat(h.weight) || 0
                          }))}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={85}
                          paddingAngle={3}
                          dataKey="value"
                          stroke="none"
                        >
                          {holdings.map((_, i) => (
                            <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val: number, name: string) => [`${formatNumber(val, numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`, name]}
                          contentStyle={{ borderRadius: '12px', border: '1px solid rgba(0,0,0,0.05)', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                          itemStyle={{ color: '#1a1a1a', fontWeight: 'bold' }}
                        />
                        <Legend
                          verticalAlign="bottom"
                          iconType="circle"
                          wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {holdings.length > 0 && Math.abs(100 - holdings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0)) > 0.1 && (
              <div className="mt-6 flex justify-end">
                <p className="text-xs text-signal-error font-medium bg-error/10 px-3 py-1.5 rounded inline-block shadow-sm">
                  {r("warning_sum", { sum: formatNumber(holdings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0), numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })}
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
                  <h2 className="mb-4 label-caps">{r("summary")}</h2>
                  <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">{result.summary}</p>
                </section>

                <div className="grid gap-6 md:grid-cols-4">
                  {[
                    { label: "HHI", value: formatNumber(result.hhi, numberLocale, { minimumFractionDigits: 4, maximumFractionDigits: 4 }) },
                    { label: "Top holding", value: `${formatNumber(result.top_holding_pct, numberLocale)}%` },
                    { label: "Sectores", value: String(result.num_sectors) },
                    { label: "Correlación media", value: avgCorr != null ? formatNumber(avgCorr, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—" },
                  ].map((m) => (
                    <div key={m.label} className="card p-5 text-center">
                      <p className="label-caps">{m.label}</p>
                      <p className="mt-2 data-value text-2xl">{m.value}</p>
                    </div>
                  ))}
                </div>

                <section className="card p-5">
                  <h2 className="mb-4 label-caps">Exposición sectorial</h2>
                  <div className="space-y-3">
                    {result.sector_exposure.map((s) => (
                      <div key={s.sector}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="text-on-surface-variant">{s.sector}</span>
                          <span className="data-value-sm">{formatNumber(s.exposure_pct, numberLocale)}%</span>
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
                    <>
                      <div className="flex flex-wrap items-start gap-6">
                        <div className="overflow-x-auto">
                          <table className="text-xs" style={{ borderSpacing: 3, borderCollapse: "separate" }}>
                            <thead>
                              <tr>
                                <th className="sticky left-0 z-10 bg-surface-container-lowest px-2 py-1" />
                                {holdings.map((h) => (
                                  <th key={h.ticker} className="whitespace-nowrap px-2 py-1 font-medium text-on-surface-variant">
                                    {h.ticker}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {(() => {
                                const corrLookup = buildCorrelationLookup(result.correlation_matrix)
                                return holdings.map((rowH) => (
                                  <tr key={rowH.ticker}>
                                    <th className="sticky left-0 z-10 whitespace-nowrap bg-surface-container-lowest px-2 py-1.5 text-left font-medium text-on-surface-variant">
                                      {rowH.ticker}
                                    </th>
                                    {holdings.map((colH) => {
                                      const value = getCorrelationValue(corrLookup, rowH.ticker, colH.ticker)
                                      const isDiagonal = rowH.ticker === colH.ticker
                                      const intensity = value != null ? Math.abs(value) / Math.max(maxCorr, 0.01) : 0
                                      return (
                                        <td
                                          key={colH.ticker}
                                          className={`rounded px-2 py-1.5 text-center ${isDiagonal ? "bg-surface-container-high font-semibold" : ""}`}
                                          style={value != null && !isDiagonal ? {
                                            backgroundColor: value >= 0
                                              ? `rgba(46, 125, 50, ${0.08 + intensity * 0.15})`
                                              : `rgba(217, 119, 87, ${0.08 + intensity * 0.15})`,
                                          } : undefined}
                                        >
                                          {value != null ? (
                                            <span className={isDiagonal ? "" : value >= 0 ? "text-positive" : "text-accent-terra"}>
                                              {formatNumber(value, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </span>
                                          ) : "—"}
                                        </td>
                                      )
                                    })}
                                  </tr>
                                ))
                              })()}
                            </tbody>
                          </table>
                        </div>

                        {/* Leyenda de color: aprovecha el hueco que deja la
                            tabla en carteras con pocos activos. */}
                        <div className="hidden md:flex gap-2 shrink-0" style={{ minHeight: 140 }}>
                          <div
                            className="w-3 rounded-full"
                            style={{ background: "linear-gradient(to bottom, rgba(46,125,50,0.85), rgba(46,125,50,0.1) 48%, rgba(217,119,87,0.1) 52%, rgba(217,119,87,0.85))" }}
                          />
                          <div className="flex flex-col justify-between py-0.5 text-[10px] text-on-surface-variant">
                            <span>+1</span>
                            <span>0</span>
                            <span>-1</span>
                          </div>
                        </div>
                      </div>

                      {(highestCorr || lowestCorr) && (
                        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs">
                          {highestCorr && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-on-surface-variant">Mayor correlación:</span>
                              <span className="font-medium text-positive">
                                {highestCorr.asset_1}–{highestCorr.asset_2} ({formatNumber(highestCorr.correlation, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                              </span>
                            </div>
                          )}
                          {lowestCorr && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-on-surface-variant">Menor correlación:</span>
                              <span className={`font-medium ${lowestCorr.correlation < 0 ? "text-accent-terra" : "text-positive"}`}>
                                {lowestCorr.asset_1}–{lowestCorr.asset_2} ({formatNumber(lowestCorr.correlation, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      <p className="mt-3 text-[11px] leading-relaxed text-on-surface-variant">
                        Valores cercanos a 1 indican que los activos se mueven juntos; los negativos indican que se compensan entre sí.
                      </p>
                    </>
                  )}
                </section>

                <section className="card p-5">
                  <h2 className="mb-3 label-caps">{r("profile_why_title")}</h2>
                  <div className="space-y-3 text-sm leading-relaxed text-on-surface-variant">
                    <p>{r("profile_why_p1")}</p>
                    <p>{r("profile_why_p2")}</p>

                    <div>
                      <h3 className="mb-1 font-semibold text-ink-primary">{r("profile_why_calc_title")}</h3>
                      <p>{r("profile_why_calc_intro")}</p>
                      <ul className="mt-2 list-inside list-disc space-y-1.5">
                        <li><strong className="text-ink-primary">{r("profile_why_item1_title")}:</strong> {r("profile_why_item1_body")}</li>
                        <li><strong className="text-ink-primary">{r("profile_why_item2_title")}:</strong> {r("profile_why_item2_body")}</li>
                        <li><strong className="text-ink-primary">{r("profile_why_item3_title")}:</strong> {r("profile_why_item3_body")}</li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="mb-1 font-semibold text-ink-primary">{r("profile_why_compliance_title")}</h3>
                      <p>{r("profile_why_compliance_intro")}</p>
                      <ul className="mt-2 list-inside list-disc space-y-1.5">
                        <li><strong className="text-ink-primary">{r("profile_why_item4_title")}:</strong> {r("profile_why_item4_body")}</li>
                      </ul>
                    </div>

                    <p>{r("profile_why_summary")}</p>
                  </div>
                </section>

                <section className="card p-5">
                  <h2 className="mb-3 label-caps">{r("corr_why_title")}</h2>
                  <div className="space-y-3 text-sm leading-relaxed text-on-surface-variant">
                    <p>{r("corr_why_p1")}</p>

                    <div>
                      <h3 className="mb-1 font-semibold text-ink-primary">{r("corr_why_scale_title")}</h3>
                      <p>{r("corr_why_scale_intro")}</p>
                      <ul className="mt-2 list-inside list-disc space-y-1.5">
                        <li><strong className="text-ink-primary">{r("corr_why_scale_pos_title")}:</strong> {r("corr_why_scale_pos_body")}</li>
                        <li><strong className="text-ink-primary">{r("corr_why_scale_zero_title")}:</strong> {r("corr_why_scale_zero_body")}</li>
                        <li><strong className="text-ink-primary">{r("corr_why_scale_neg_title")}:</strong> {r("corr_why_scale_neg_body")}</li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="mb-1 font-semibold text-ink-primary">{r("corr_why_portfolio_title")}</h3>
                      <p>{r("corr_why_portfolio_intro")}</p>
                      <ul className="mt-2 list-inside list-disc space-y-1.5">
                        <li><strong className="text-ink-primary">{r("corr_why_scenario1_title")}</strong> {r("corr_why_scenario1_body")}</li>
                        <li><strong className="text-ink-primary">{r("corr_why_scenario2_title")}</strong> {r("corr_why_scenario2_body")}</li>
                        <li><strong className="text-ink-primary">{r("corr_why_scenario3_title")}</strong> {r("corr_why_scenario3_body")}</li>
                      </ul>
                    </div>

                    <p>{r("corr_why_summary")}</p>
                  </div>
                </section>
              </>
            )
          }
        </>
      )}
    </div >
  )
}
