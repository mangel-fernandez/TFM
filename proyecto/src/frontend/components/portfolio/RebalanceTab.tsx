"use client"

import { useState, useEffect } from "react"
import { api, type PortfolioAssetOut, type RebalanceResponse } from "@/lib/api"
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts"
import { useCurrency } from "@/components/providers/CurrencyProvider"

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899', '#06b6d4', '#f97316', '#64748b', '#84cc16']

interface Props {
  portfolioId: string
  assets: PortfolioAssetOut[]
}

export default function RebalanceTab({ portfolioId, assets }: Props) {
  const { formatCurrency } = useCurrency()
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
      setError(e instanceof Error ? e.message : "Error al calcular rebalanceo")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-5 border-l-4 border-l-accent-terra">
        <h3 className="mb-2 label-caps">Configurador de pesos objetivo</h3>
        <p className="text-sm text-on-surface-variant font-body-sm mb-4 leading-relaxed tracking-tight">
          Define el peso ideal para cada activo. El sistema calculará matemáticamente la diferencia monetaria y en unidades que debes ajustar para cuadrar la cartera.
        </p>
        <div className="space-y-2">
          {assets.map((a) => (
            <div key={a.symbol} className="flex items-center gap-3">
              <span className="data-value-sm w-24">{a.symbol}</span>
              <input
                type="number"
                value={targets[a.symbol] || ""}
                onChange={(e) => setTargets((prev) => ({ ...prev, [a.symbol]: e.target.value }))}
                placeholder="% objetivo"
                min="0"
                max="100"
                step="0.1"
                className="input w-28"
              />
              <span className="text-on-surface-variant text-sm">%</span>
            </div>
          ))}
        </div>
        <button onClick={calculate} disabled={loading || assets.length === 0} className="btn-primary mt-4 w-full">
          {loading ? "Calculando..." : "Calcular rebalanceo"}
        </button>
      </div>

      {error && <p className="text-error text-sm">{error}</p>}

      {result && (
        <div className="card overflow-hidden mt-8">
          <div className="card-header pb-2 border-none">
            <h3 className="label-caps mb-1">Impacto del Rebalanceo</h3>
            <p className="text-sm text-on-surface-variant font-body-sm mb-4">
              Comparativa visual: Peso Actual frente a Objetivo proyectado.
            </p>
          </div>

          <div className="px-4 pb-6 pt-2 h-[320px] w-full flex flex-col md:flex-row gap-4">
            {/* Actuial Donut */}
            <div className="w-full md:w-1/2 h-full flex flex-col items-center">
              <span className="label-caps mb-2">Peso Actual</span>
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
                  >
                    {result.results.map((entry, index) => (
                      <Cell key={`cell-curr-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '6px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '13px' }}
                    formatter={(value: number) => [`${(value * 100).toFixed(1)}%`, 'Peso Actual']}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Target Donut */}
            <div className="w-full md:w-1/2 h-full flex flex-col items-center">
              <span className="label-caps mb-2 text-primary">Peso Objetivo</span>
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
                  >
                    {result.results.map((entry, index) => (
                      <Cell key={`cell-tgt-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '6px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '13px' }}
                    formatter={(value: number) => [`${(value * 100).toFixed(1)}%`, 'Peso Objetivo']}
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
                  <th className="w-1/5 label-caps px-4 py-3 text-left">Símbolo</th>
                  <th className="w-1/5 label-caps px-4 py-3 text-right">Peso actual</th>
                  <th className="w-1/5 label-caps px-4 py-3 text-right">Peso objetivo</th>
                  <th className="w-1/5 label-caps px-4 py-3 text-right">Delta uds.</th>
                  <th className="w-1/5 label-caps px-4 py-3 text-right">Delta valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {result.results.map((r) => (
                  <tr key={r.symbol} className="hover:bg-surface-container/30 transition-colors">
                    <td className="px-4 py-3 font-medium text-ink-primary dark:text-gray-100">{r.symbol}</td>
                    <td className="px-4 py-3 text-right">{(r.current_weight * 100).toFixed(1)}%</td>
                    <td className="px-4 py-3 text-right font-medium text-ink-primary dark:text-white">{(r.target_weight * 100).toFixed(1)}%</td>
                    <td className="px-4 py-3">
                      <div className={`flex items-center justify-end font-bold tabular-nums ${r.delta_units >= 0 ? "text-success metric-up" : "text-error metric-down"}`}>
                        {r.delta_units > 0 ? "+" : ""}{r.delta_units.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
    </div>
  )
}
