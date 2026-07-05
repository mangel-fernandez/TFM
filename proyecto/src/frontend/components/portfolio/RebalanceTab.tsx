"use client"

import { useState } from "react"
import { api, type PortfolioAssetOut, type RebalanceResponse } from "@/lib/api"

interface Props {
  portfolioId: string
  assets: PortfolioAssetOut[]
}

export default function RebalanceTab({ portfolioId, assets }: Props) {
  const [targets, setTargets] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {}
    const equal = assets.length > 0 ? (100 / assets.length).toFixed(1) : "0"
    assets.forEach((a) => { initial[a.symbol] = equal })
    return initial
  })
  const [result, setResult] = useState<RebalanceResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
      <div className="card p-5">
        <h3 className="mb-3 label-caps">Peso objetivo</h3>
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
        <div className="card overflow-hidden">
          <div className="card-header">
            <h3 className="label-caps">Resultado de rebalanceo</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-paper-base">
                  <th className="label-caps px-4 py-2.5 text-left">Símbolo</th>
                  <th className="label-caps px-4 py-2.5 text-right">Peso actual</th>
                  <th className="label-caps px-4 py-2.5 text-right">Peso objetivo</th>
                  <th className="label-caps px-4 py-2.5 text-right">Delta uds.</th>
                  <th className="label-caps px-4 py-2.5 text-right">Delta valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {result.results.map((r) => (
                  <tr key={r.symbol}>
                    <td className="px-4 py-2.5 data-value-sm">{r.symbol}</td>
                    <td className="px-4 py-2.5 text-right">{(r.current_weight * 100).toFixed(1)}%</td>
                    <td className="px-4 py-2.5 text-right">{(r.target_weight * 100).toFixed(1)}%</td>
                    <td className={`px-4 py-2.5 text-right ${r.delta_units >= 0 ? "metric-up" : "metric-down"}`}>
                      {r.delta_units >= 0 ? "+" : ""}{r.delta_units.toFixed(2)}
                    </td>
                    <td className={`px-4 py-2.5 text-right ${r.delta_value >= 0 ? "metric-up" : "metric-down"}`}>
                      {r.delta_value >= 0 ? "+" : ""}${Math.abs(r.delta_value).toFixed(0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-divider">
            <p className="text-xs text-on-surface-variant">{result.disclaimer}</p>
          </div>
        </div>
      )}
    </div>
  )
}
