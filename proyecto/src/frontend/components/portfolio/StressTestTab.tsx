"use client"

import { useState, useEffect, useCallback } from "react"
import { api, type StressResultOut, type StressHistoryOut } from "@/lib/api"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts"
import { useTranslations } from "next-intl"
import { useCurrency } from "@/components/providers/CurrencyProvider"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"
import { buildStressChartData } from "@/lib/stress-chart"

interface Props {
  portfolioId: string
}

export default function StressTestTab({ portfolioId }: Props) {
  const { currencySymbol } = useCurrency()
  const numberLocale = useNumberLocale()
  const t = useTranslations("portfolio.stress_test")
  const [scenarioName, setScenarioName] = useState("")
  const [shockPct, setShockPct] = useState("")
  const [scenarios, setScenarios] = useState<{ name: string; shock_pct: number }[]>([])
  const [results, setResults] = useState<StressResultOut[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [history, setHistory] = useState<StressHistoryOut[]>([])

  const loadHistory = useCallback(async () => {
    try {
      const data = await api.getStressTestHistory(portfolioId)
      setHistory(data)
    } catch { /* silently handle missing history */ }
  }, [portfolioId])

  useEffect(() => {
    setScenarios([])
    setResults(null)
    setScenarioName("")
    setShockPct("")
    loadHistory()
  }, [portfolioId, loadHistory])

  const handleDeleteHistory = async (e: React.MouseEvent, testId: string) => {
    e.stopPropagation()
    try {
      await api.deleteStressTestHistory(portfolioId, testId)
      setHistory((prev) => prev.filter(h => h.id !== testId))
    } catch (e) {
      console.error(e)
    }
  }

  const addScenario = () => {
    const name = scenarioName.trim()
    const shock = parseFloat(shockPct)
    if (!name || isNaN(shock)) return
    setScenarios((prev) => [...prev, { name, shock_pct: shock }])
    setScenarioName("")
    setShockPct("")
  }

  const execute = async () => {
    if (scenarios.length === 0) return
    setLoading(true)
    setError(null)
    try {
      const data = await api.stressTest(portfolioId, { scenarios })
      setResults(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : t("err_exec"))
    } finally {
      setLoading(false)
      loadHistory()
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-5 border-l-4 border-l-accent-terra">
        <h3 className="mb-2 label-caps">{t("title")}</h3>
        <p className="text-sm text-on-surface-variant font-body-sm mb-4 leading-relaxed tracking-tight">
          {t("subtitle")} <br />
          <strong>{t("example")}</strong> {t("example_text")}
        </p>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={scenarioName}
            onChange={(e) => setScenarioName(e.target.value)}
            placeholder={t("name_placeholder")}
            className="input flex-1"
          />
          <input
            type="number"
            value={shockPct}
            onChange={(e) => setShockPct(e.target.value)}
            placeholder={t("shock_placeholder")}
            className="input w-28"
          />
          <button onClick={addScenario} disabled={!scenarioName.trim() || !shockPct} className="btn-secondary">
            {t("btn_add")}
          </button>
        </div>

        {scenarios.length > 0 && (
          <div className="mt-3 space-y-1">
            {scenarios.map((s, i) => (
              <div key={i} className="flex items-center justify-between rounded bg-surface-container px-3 py-2 text-sm">
                <span>{s.name}</span>
                <div className="flex items-center gap-3">
                  <span className="data-value-sm">{s.shock_pct}%</span>
                  <button onClick={() => setScenarios((p) => p.filter((_, j) => j !== i))} className="text-xs text-error hover:underline">
                    {t("btn_remove")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button onClick={execute} disabled={scenarios.length === 0 || loading} className="btn-primary mt-4 w-full">
          {loading ? t("btn_executing") : t("btn_execute")}
        </button>
      </div>

      {error && <p className="text-error text-sm">{error}</p>}

      {results && (
        <div className="card overflow-hidden mt-8">
          <div className="card-header pb-2 border-none">
            <h3 className="label-caps mb-1">{t("chart_title")}</h3>
            <p className="text-sm text-on-surface-variant font-body-sm mb-4">
              {t("chart_subtitle")}
            </p>
          </div>

          <div className="px-4 pb-6 pt-2 h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {(() => {
                const chartData = buildStressChartData(results, t("chart_portfolio"), t("chart_sim"))
                const COLORS = ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#ec4899', '#8b5cf6']

                return (
                  <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" opacity={0.6} />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: '#6B7280' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#6B7280' }}
                      axisLine={false}
                      tickLine={false}
                      domain={['auto', 'auto']}
                      tickFormatter={(val) => val >= 1000 ? `${(val / 1000).toFixed(0)}k` : `${val}`}
                      label={{ value: currencySymbol, position: 'top', offset: 10, fill: "#D97757", fontSize: 14, fontWeight: "bold" }}
                    />
                    <Tooltip
                      cursor={{ stroke: 'rgba(0,0,0,0.1)', strokeWidth: 1, strokeDasharray: '4 4' }}
                      contentStyle={{ borderRadius: '6px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '13px' }}
                      formatter={(value: number, name: string) => [`${currencySymbol}${formatNumber(value, numberLocale, { maximumFractionDigits: 0 })}`, name]}
                      labelFormatter={(label) => t("day_label", { day: label })}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                    <Line type="monotone" dataKey={t("chart_portfolio")} stroke="#9CA3AF" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                    {results.map((r, i) => (
                      <Line
                        key={r.scenario}
                        type="monotone"
                        dataKey={r.scenario}
                        stroke={COLORS[i % COLORS.length]}
                        strokeWidth={2.5}
                        strokeDasharray="5 5"
                        dot={{ r: 4, strokeWidth: 2 }}
                        activeDot={{ r: 6 }}
                      />
                    ))}
                  </LineChart>
                )
              })()}
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto border-t border-divider">
            <table className="w-full text-sm table-fixed">
              <thead>
                <tr className="bg-paper-base">
                  <th className="w-[25%] label-caps px-4 py-3 text-left">{t("th_scenario")}</th>
                  <th className="w-[15%] label-caps px-4 py-3 text-right">{t("th_shock")}</th>
                  <th className="w-[15%] label-caps px-4 py-3 text-right">{t("th_impact_pct")}</th>
                  <th className="w-[15%] label-caps px-4 py-3 text-right">{t("th_cur_val")}</th>
                  <th className="w-[15%] label-caps px-4 py-3 text-right">{t("th_str_val")}</th>
                  <th className="w-[15%] label-caps px-4 py-3 text-right">{t("th_impact_val")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {results.map((r) => (
                  <tr key={r.scenario} className="hover:bg-surface-container/30 transition-colors">
                    <td className="px-4 py-3 font-medium truncate" title={r.scenario}>{r.scenario}</td>
                    <td className="px-4 py-3 text-right data-value-sm text-ink-primary font-mono">{r.shock_pct}%</td>
                    <td className="px-4 py-3">
                      <div className={`flex items-center justify-end w-full tabular-nums font-bold ${r.portfolio_impact_pct < 0 ? "text-error metric-down" : "text-success metric-up"}`}>
                        {r.portfolio_impact_pct > 0 ? "+" : ""}{formatNumber(r.portfolio_impact_pct, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right data-value-sm">
                      {r.current_value ? `$${formatNumber(r.current_value, numberLocale, { maximumFractionDigits: 0 })}` : "-"}
                    </td>
                    <td className="px-4 py-3 text-right data-value-sm">
                      {r.stressed_value ? `$${formatNumber(r.stressed_value, numberLocale, { maximumFractionDigits: 0 })}` : "-"}
                    </td>
                    <td className="px-4 py-3">
                      <div className={`flex items-center justify-end w-full tabular-nums font-bold ${(r.impact_value || 0) < 0 ? "text-error metric-down" : "text-success metric-up"}`}>
                        {(r.impact_value || 0) > 0 ? "+" : ""}{r.impact_value ? `$${formatNumber(Math.abs(r.impact_value), numberLocale, { maximumFractionDigits: 0 })}` : "-"}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-divider">
            <p className="text-[11px] font-body-sm text-on-surface-variant">{t("disclaimer")}</p>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-8">
          <h3 className="label-caps mb-3 text-ink-primary">{t("history_title")}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {history.map((h) => (
              <button
                key={h.id}
                className="relative group flex flex-col items-start bg-paper-base border border-divider hover:border-accent-terra/50 hover:bg-surface-container rounded p-3 transition-all text-left"
                onClick={() => {
                  setScenarios(h.scenarios as any)
                  setResults(h.results as any)
                }}
              >
                <div className="flex items-center justify-between w-full pr-6">
                  <span className="font-headline-md text-sm text-ink-primary truncate">
                    {h.scenarios.map((s: any) => s.name || `Shock ${s.shock_pct}%`).join(" + ")}
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">refresh</span>
                </div>
                <span className="text-[11px] text-on-surface-variant mt-1.5 opacity-80">
                  {t("history_executed")} {new Date(h.created_at).toLocaleDateString()} {t("history_at")} {new Date(h.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span
                  onClick={(e) => handleDeleteHistory(e, h.id)}
                  className="absolute top-2 right-2 p-1 text-on-surface-variant opacity-0 group-hover:opacity-100 hover:text-error hover:bg-surface-container rounded transition-all"
                  title={t("btn_delete_history")}
                >
                  <span className="material-symbols-outlined text-[16px] block">delete</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="card p-5">
        <h3 className="mb-3 label-caps">{t("stress_why_title")}</h3>
        <div className="space-y-3 text-sm leading-relaxed text-on-surface-variant">
          <p>{t("stress_why_p1")}</p>
          <p>{t("stress_why_p2")}</p>

          <div>
            <h4 className="mb-1 font-semibold text-ink-primary">{t("stress_why_general_title")}</h4>
            <p>{t("stress_why_general_body")}</p>
          </div>

          <div>
            <h4 className="mb-1 font-semibold text-ink-primary">{t("stress_why_portfolio_title")}</h4>
            <p>{t("stress_why_portfolio_intro")}</p>
            <ul className="mt-2 list-inside list-disc space-y-1.5">
              <li><strong className="text-ink-primary">{t("stress_why_scenario1_title")}</strong> {t("stress_why_scenario1_body")}</li>
              <li><strong className="text-ink-primary">{t("stress_why_scenario2_title")}</strong> {t("stress_why_scenario2_body")}</li>
              <li><strong className="text-ink-primary">{t("stress_why_scenario3_title")}</strong> {t("stress_why_scenario3_body")}</li>
              <li>
                <strong className="text-ink-primary">{t("stress_why_scenario4_title")}</strong> {t("stress_why_scenario4_body")}
                <ul className="mt-1.5 list-inside list-[circle] space-y-1 pl-4">
                  <li>{t("stress_why_scenario4_item1")}</li>
                  <li>{t("stress_why_scenario4_item2")}</li>
                  <li>{t("stress_why_scenario4_item3")}</li>
                </ul>
              </li>
            </ul>
          </div>

          <p>{t("stress_why_summary")}</p>
        </div>
      </div>
    </div>
  )
}
