"use client"

import { useState } from "react"
import { api, type StressResultOut } from "@/lib/api"

const DISCLAIMER = "Los valores mostrados son el resultado matemático de aplicar los shocks introducidos. No constituyen recomendaciones de inversión."

interface Props {
  portfolioId: string
}

export default function StressTestTab({ portfolioId }: Props) {
  const [scenarioName, setScenarioName] = useState("")
  const [shockPct, setShockPct] = useState("")
  const [scenarios, setScenarios] = useState<{ name: string; shock_pct: number }[]>([])
  const [results, setResults] = useState<StressResultOut[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
      setError(e instanceof Error ? e.message : "Error al ejecutar stress test")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <h3 className="mb-3 label-caps">Definir escenarios</h3>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={scenarioName}
            onChange={(e) => setScenarioName(e.target.value)}
            placeholder="Nombre escenario"
            className="input flex-1"
          />
          <input
            type="number"
            value={shockPct}
            onChange={(e) => setShockPct(e.target.value)}
            placeholder="Shock %"
            className="input w-28"
          />
          <button onClick={addScenario} disabled={!scenarioName.trim() || !shockPct} className="btn-secondary">
            Añadir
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
                    Quitar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button onClick={execute} disabled={scenarios.length === 0 || loading} className="btn-primary mt-4 w-full">
          {loading ? "Ejecutando..." : "Ejecutar stress test"}
        </button>
      </div>

      {error && <p className="text-error text-sm">{error}</p>}

      {results && (
        <div className="card overflow-hidden">
          <div className="card-header">
            <h3 className="label-caps">Resultados</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-paper-base">
                  <th className="label-caps px-4 py-2.5 text-left">Escenario</th>
                  <th className="label-caps px-4 py-2.5 text-right">Shock</th>
                  <th className="label-caps px-4 py-2.5 text-right">Impacto cartera</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {results.map((r) => (
                  <tr key={r.scenario}>
                    <td className="px-4 py-2.5">{r.scenario}</td>
                    <td className="px-4 py-2.5 text-right data-value-sm">{r.shock_pct}%</td>
                    <td className={`px-4 py-2.5 text-right ${r.portfolio_impact_pct < 0 ? "metric-down" : "metric-up"}`}>
                      {r.portfolio_impact_pct.toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-divider">
            <p className="text-xs text-on-surface-variant">{DISCLAIMER}</p>
          </div>
        </div>
      )}
    </div>
  )
}
