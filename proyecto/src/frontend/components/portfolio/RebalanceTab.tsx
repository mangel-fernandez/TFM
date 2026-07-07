"use client"

import { useState, useEffect } from "react"
import { api, type PortfolioAssetOut, type RebalanceResponse } from "@/lib/api"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts"

interface Props {
  portfolioId: string
  assets: PortfolioAssetOut[]
}

export default function RebalanceTab({ portfolioId, assets }: Props) {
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

          <div className="px-4 pb-6 pt-2 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={result.results} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" opacity={0.6} />
                <XAxis
                  dataKey="symbol"
                  tick={{ fontSize: 11, fill: '#6B7280' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6B7280' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => `${(val * 100).toFixed(0)}%`}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                  contentStyle={{ borderRadius: '6px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '13px' }}
                  formatter={(value: number, name: string) => [`${(value * 100).toFixed(1)}%`, name === 'current_weight' ? 'Peso Actual' : 'Peso Objetivo']}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="current_weight" name="Peso Actual" fill="#9CA3AF" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <Bar dataKey="target_weight" name="Peso Objetivo" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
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
                        {r.delta_value > 0 ? "+" : ""}${Math.abs(r.delta_value).toLocaleString('en-US', { maximumFractionDigits: 0 })}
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
