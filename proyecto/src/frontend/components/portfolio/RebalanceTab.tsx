"use client"

import { useState, useEffect } from "react"
import { useTranslations } from "next-intl"
import { api, type PortfolioAssetOut, type RebalanceResponse } from "@/lib/api"
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts"
import { useCurrency } from "@/components/providers/CurrencyProvider"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899', '#06b6d4', '#f97316', '#64748b', '#84cc16']

const RADIAN = Math.PI / 180
const MIN_LABEL_PCT = 0.04

// Porcentaje sobre el propio anillo (estilo "donut chart" clásico). Por
// debajo de MIN_LABEL_PCT no se dibuja texto: en carteras muy concentradas
// las porciones minúsculas no tienen hueco para un número legible — se
// identifican igualmente por color en la leyenda de abajo.
function renderDonutPercentLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent }: {
  cx: number; cy: number; midAngle: number; innerRadius: number; outerRadius: number; percent: number
}) {
  if (percent < MIN_LABEL_PCT) return null
  const radius = innerRadius + (outerRadius - innerRadius) / 2
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)
  return (
    <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={12} fontWeight={700}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  )
}

interface Props {
  portfolioId: string
  assets: PortfolioAssetOut[]
}

export default function RebalanceTab({ portfolioId, assets }: Props) {
  const { formatCurrency } = useCurrency()
  const numberLocale = useNumberLocale()
  const t = useTranslations("portfolio.rebalance")
  const [targets, setTargets] = useState<Record<string, string>>({})
  const [result, setResult] = useState<RebalanceResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const initial: Record<string, string> = {}
    const equal = assets.length > 0 ? (100 / assets.length).toFixed(1) : "0"
    assets.forEach((a) => { initial[a.symbol] = equal })
    setTargets(initial)
    setResult(null)
  }, [portfolioId, assets])

  const calculate = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.rebalance(portfolioId, {
        targets: Object.entries(targets)
          .filter(([, v]) => parseFloat(v) > 0)
          .map(([symbol, v]) => ({ symbol, target_weight: parseFloat(v) / 100 })),
      })
      setResult(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : t("err_calc"))
    } finally {
      setLoading(false)
    }
  }

  const totalCurrentValue = assets.reduce(
    (s, a) => s + (a.current_price ?? a.avg_buy_price ?? 0) * a.quantity,
    0
  )

  return (
    <div className="space-y-4">
      <div className="card p-5 border-l-4 border-l-accent-terra">
        <h3 className="mb-2 label-caps">{t("title")}</h3>
        <p className="text-sm text-on-surface-variant font-body-sm mb-4 leading-relaxed tracking-tight">
          {t("subtitle")}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-divider">
                <th className="label-caps px-2 py-2 text-left">{t("th_symbol")}</th>
                <th className="label-caps px-2 py-2 text-left">{t("th_name")}</th>
                <th className="label-caps px-2 py-2 text-right">{t("th_curr")}</th>
                <th className="label-caps px-2 py-2 text-right">{t("th_curr_value")}</th>
                <th className="label-caps px-2 py-2 text-right">{t("th_tgt")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {assets.map((a) => {
                const value = (a.current_price ?? a.avg_buy_price ?? 0) * a.quantity
                const weight = totalCurrentValue > 0 ? value / totalCurrentValue : 0
                return (
                  <tr key={a.symbol}>
                    <td className="data-value-sm px-2 py-2 whitespace-nowrap">{a.symbol}</td>
                    <td className="px-2 py-2 max-w-[220px] truncate text-on-surface-variant">{a.name}</td>
                    <td className="px-2 py-2 text-right text-on-surface-variant tabular-nums">{formatNumber(weight * 100, numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</td>
                    <td className="px-2 py-2 text-right text-on-surface-variant tabular-nums">{formatCurrency(value, 0)}</td>
                    <td className="px-2 py-2">
                      <div className="flex items-center justify-end gap-1.5">
                        <input
                          type="number"
                          value={targets[a.symbol] || ""}
                          onChange={(e) => setTargets((prev) => ({ ...prev, [a.symbol]: e.target.value }))}
                          placeholder={t("placeholder_pct")}
                          min="0"
                          max="100"
                          step="0.1"
                          className="input w-24 shrink-0 text-right"
                        />
                        <span className="text-on-surface-variant text-sm">%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <button onClick={calculate} disabled={loading || assets.length === 0} className="btn-primary mt-4 w-full">
          {loading ? t("btn_calculating") : t("btn_calc")}
        </button>
      </div>

      {error && <p className="text-error text-sm">{error}</p>}

      {result && (
        <div className="card overflow-hidden mt-8">
          <div className="card-header pb-2 border-none">
            <h3 className="label-caps mb-1">{t("result_title")}</h3>
            <p className="text-sm text-on-surface-variant font-body-sm mb-4">
              {t("result_subtitle")}
            </p>
          </div>

          <div className="px-4 pb-6 pt-2 h-[320px] w-full flex flex-col md:flex-row gap-4">
            {/* Actuial Donut */}
            <div className="w-full md:w-1/2 h-full flex flex-col items-center">
              <span className="label-caps mb-2">{t("chart_curr")}</span>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={result.results}
                    dataKey="current_weight"
                    nameKey="symbol"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={2}
                    label={renderDonutPercentLabel}
                    labelLine={false}
                  >
                    {result.results.map((entry, index) => (
                      <Cell key={`cell-curr-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '6px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '13px' }}
                    formatter={(value: number) => [`${formatNumber(value * 100, numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`, t("chart_curr")]}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Target Donut */}
            <div className="w-full md:w-1/2 h-full flex flex-col items-center">
              <span className="label-caps mb-2 text-primary">{t("chart_tgt")}</span>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={result.results}
                    dataKey="target_weight"
                    nameKey="symbol"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={2}
                    label={renderDonutPercentLabel}
                    labelLine={false}
                  >
                    {result.results.map((entry, index) => (
                      <Cell key={`cell-tgt-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '6px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '13px' }}
                    formatter={(value: number) => [`${formatNumber(value * 100, numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`, t("chart_tgt")]}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-x-auto border-t border-divider">
            <table className="w-full text-sm table-fixed">
              <thead>
                <tr className="bg-paper-base">
                  <th className="w-1/5 label-caps px-4 py-3 text-left">{t("th_symbol")}</th>
                  <th className="w-1/5 label-caps px-4 py-3 text-right">{t("th_curr")}</th>
                  <th className="w-1/5 label-caps px-4 py-3 text-right">{t("th_tgt")}</th>
                  <th className="w-1/5 label-caps px-4 py-3 text-right">{t("th_delta_units")}</th>
                  <th className="w-1/5 label-caps px-4 py-3 text-right">{t("th_delta_val")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {result.results.map((r) => (
                  <tr key={r.symbol} className="hover:bg-surface-container/30 transition-colors">
                    <td className="px-4 py-3 font-medium text-ink-primary dark:text-gray-100">{r.symbol}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(r.current_weight * 100, numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</td>
                    <td className="px-4 py-3 text-right font-medium text-ink-primary dark:text-white">{formatNumber(r.target_weight * 100, numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</td>
                    <td className="px-4 py-3">
                      <div className={`flex items-center justify-end gap-1 font-bold tabular-nums ${r.delta_units > 0 ? "text-success metric-up" : r.delta_units < 0 ? "text-error metric-down" : "text-on-surface-variant"}`}>
                        {r.delta_units > 0 ? "+" : ""}{formatNumber(r.delta_units, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className={`flex items-center justify-end font-bold tabular-nums ${r.delta_value >= 0 ? "text-success metric-up" : "text-error metric-down"}`}>
                        {r.delta_value > 0 ? "+" : ""}{formatCurrency(r.delta_value, 0)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-divider">
            <p className="text-[11px] font-body-sm text-on-surface-variant leading-relaxed">{result.disclaimer}</p>
          </div>
        </div>
      )}

      <div className="card p-5">
        <h3 className="mb-3 label-caps">{t("rebalance_why_title")}</h3>
        <div className="space-y-3 text-sm leading-relaxed text-on-surface-variant">
          <p>{t("rebalance_why_p1")}</p>
          <p>{t("rebalance_why_p2")}</p>

          <div>
            <h4 className="mb-1 font-semibold text-ink-primary">{t("rebalance_why_technical_title")}</h4>
            <ul className="mt-2 list-inside list-disc space-y-1.5">
              <li><strong className="text-ink-primary">{t("rebalance_why_scenario1_title")}</strong> {t("rebalance_why_scenario1_body")}</li>
              <li><strong className="text-ink-primary">{t("rebalance_why_scenario2_title")}</strong> {t("rebalance_why_scenario2_body")}</li>
              <li><strong className="text-ink-primary">{t("rebalance_why_scenario3_title")}</strong> {t("rebalance_why_scenario3_body")}</li>
            </ul>
          </div>

          <p>{t("rebalance_why_summary")}</p>
        </div>
      </div>
    </div>
  )
}
