"use client"

import { useState } from "react"
import { api, type RiskResponse } from "@/lib/api"

export default function RiskPage() {
  const [holdings, setHoldings] = useState<{ ticker: string; weight: string }[]>([])
  const [tickerInput, setTickerInput] = useState("")
  const [weightInput, setWeightInput] = useState("")
  const [result, setResult] = useState<RiskResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addHolding = () => {
    const t = tickerInput.trim().toUpperCase()
    const w = parseFloat(weightInput)
    if (!t || isNaN(w) || w <= 0) return
    setHoldings((prev) => {
      const existing = prev.find((h) => h.ticker === t)
      if (existing) {
        return prev.map((h) =>
          h.ticker === t ? { ...h, weight: String(parseFloat(h.weight) + w) } : h
        )
      }
      return [...prev, { ticker: t, weight: weightInput }]
    })
    setTickerInput("")
    setWeightInput("")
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
      <header>
        <h1 className="text-2xl font-bold text-gray-100">Análisis de riesgos</h1>
        <p className="mt-1 text-sm text-gray-500">Concentración, correlación y exposición sectorial</p>
      </header>

      <section className="card-glow p-5">
        <h2 className="mb-4 text-sm font-semibold text-gray-300">Holdings</h2>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={tickerInput}
            onChange={(e) => setTickerInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addHolding()}
            placeholder="Ticker"
            className="input flex-1"
          />
          <input
            type="number"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addHolding()}
            placeholder="Peso %"
            className="input w-28"
          />
          <button onClick={addHolding} disabled={!tickerInput.trim() || !weightInput} className="btn-primary">
            Añadir
          </button>
        </div>

        {holdings.length > 0 && (
          <div className="mt-4 space-y-1">
            {holdings.map((h) => (
              <div key={h.ticker} className="flex items-center justify-between rounded-lg bg-[#0f172a] px-3 py-2 text-sm">
                <span className="font-medium text-gray-200">{h.ticker}</span>
                <div className="flex items-center gap-4">
                  <span className="text-gray-400">{h.weight}%</span>
                  <button onClick={() => removeHolding(h.ticker)} className="text-xs text-red-400 hover:text-red-300">
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button onClick={analyze} disabled={holdings.length === 0 || loading} className="btn-primary mt-4 w-full">
          {loading ? "Analizando..." : "Analizar riesgos"}
        </button>
      </section>

      {error && (
        <div className="rounded-lg border border-red-800/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {result && (
        <>
          <section className="card-glow p-5">
            <h2 className="mb-4 text-sm font-semibold text-gray-300">Resumen</h2>
            <p className="text-sm leading-relaxed text-gray-400">{result.summary}</p>
          </section>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              { label: "HHI", value: result.hhi.toFixed(4) },
              { label: "Top holding", value: `${result.top_holding_pct}%` },
              { label: "Sectores", value: String(result.num_sectors) },
            ].map((m) => (
              <div key={m.label} className="card-glow p-5 text-center">
                <p className="text-xs font-medium text-gray-500">{m.label}</p>
                <p className="mt-2 text-2xl font-bold text-gray-100">{m.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="card-glow p-5">
              <h2 className="mb-4 text-sm font-semibold text-gray-300">Exposición sectorial</h2>
              <div className="space-y-3">
                {result.sector_exposure.map((s) => (
                  <div key={s.sector}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-gray-400">{s.sector}</span>
                      <span className="font-medium text-gray-300">{s.exposure_pct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-800">
                      <div
                        className="h-full rounded-full bg-brand-500 transition-all duration-500"
                        style={{ width: `${s.exposure_pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card-glow p-5">
              <h2 className="mb-4 text-sm font-semibold text-gray-300">Correlaciones</h2>
              {result.correlation_matrix.length === 0 ? (
                <p className="text-xs text-gray-500">No hay suficientes datos históricos.</p>
              ) : (
                <div className="space-y-2">
                  {result.correlation_matrix.map((c) => {
                    const intensity = Math.abs(c.correlation) / Math.max(maxCorr, 0.01)
                    const isPositive = c.correlation >= 0
                    return (
                      <div
                        key={`${c.asset_1}-${c.asset_2}`}
                        className="flex items-center justify-between rounded-lg px-3 py-2 text-xs transition-colors"
                        style={{
                          backgroundColor: isPositive
                            ? `rgba(34, 197, 94, ${0.1 + intensity * 0.2})`
                            : `rgba(239, 68, 68, ${0.1 + intensity * 0.2})`,
                        }}
                      >
                        <span className="font-medium text-gray-300">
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
      )}
    </div>
  )
}
