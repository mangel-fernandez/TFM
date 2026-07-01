"use client"

import { useState } from "react"
import { api, type PortfolioResponse } from "@/lib/api"
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts"

const COLORS = ["#D97757", "#2e7d32", "#6366f1", "#EDA100", "#a78bfa", "#ec4899", "#06b6d4", "#f97316"]

function fmtPct(n: number | null | undefined): string {
  if (n == null) return "—"
  const v = (n * 100).toFixed(1)
  return n >= 0 ? `+${v}%` : `${v}%`
}

export default function PortfolioPage() {
  const [holdings, setHoldings] = useState<{ ticker: string; weight: string }[]>([])
  const [tickerInput, setTickerInput] = useState("")
  const [weightInput, setWeightInput] = useState("")
  const [result, setResult] = useState<PortfolioResponse | null>(null)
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

  const removeHolding = (ticker: string) => {
    setHoldings((prev) => prev.filter((h) => h.ticker !== ticker))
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
      const data = await api.analyzePortfolio(payload)
      setResult(data)
      sessionStorage.setItem("portfolio_analysis", JSON.stringify(data))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al analizar cartera")
    } finally {
      setLoading(false)
    }
  }

  const totalWeight = holdings.reduce((s, h) => s + parseFloat(h.weight || "0"), 0)
  const pieData = (result?.holdings || []).map((h) => ({
    name: h.ticker,
    value: h.weight * 100,
  }))

  return (
    <div className="animate-fade-in space-y-8">
      <header>
        <h1 className="font-headline-md text-headline-md text-ink-primary">Análisis de cartera</h1>
        <p className="mt-1 font-body-md text-body-md text-on-surface-variant">
          Construye tu cartera y obtén métricas de riesgo-retorno
        </p>
      </header>

      <section className="card p-5">
        <h2 className="mb-4 label-caps">Añadir activos</h2>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={tickerInput}
            onChange={(e) => setTickerInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addHolding()}
            placeholder="Ticker (ej: AAPL)"
            className="input flex-1"
          />
          <input
            type="number"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addHolding()}
            placeholder="Peso %"
            min="0"
            max="100"
            className="input w-28"
          />
          <button
            onClick={addHolding}
            disabled={!tickerInput.trim() || !weightInput}
            className="btn-primary"
          >
            Añadir
          </button>
        </div>

        {holdings.length > 0 && (
          <div className="mt-4 overflow-hidden rounded border border-divider">
            <div className="grid grid-cols-4 gap-2 bg-paper-base px-4 py-2 label-caps">
              <span>Ticker</span>
              <span>Peso</span>
              <span>%</span>
              <span></span>
            </div>
            {holdings.map((h) => (
              <div
                key={h.ticker}
                className="grid grid-cols-4 gap-2 border-t border-divider px-4 py-2.5 text-sm"
              >
                <span className="data-value-sm">{h.ticker}</span>
                <span className="text-on-surface-variant">{h.weight}%</span>
                <span className="text-on-surface-variant">
                  {totalWeight > 0
                    ? `${((parseFloat(h.weight) / totalWeight) * 100).toFixed(1)}%`
                    : "—"}
                </span>
                <button
                  onClick={() => removeHolding(h.ticker)}
                  className="text-xs text-error hover:underline"
                >
                  Eliminar
                </button>
              </div>
            ))}
            <div className="border-t border-divider bg-paper-base px-4 py-2 label-caps" style={{ opacity: 0.7 }}>
              Total: {totalWeight.toFixed(1)}%
              {totalWeight !== 100 && totalWeight > 0 && " (se normalizará a 100%)"}
            </div>
          </div>
        )}

        <button
          onClick={analyze}
          disabled={holdings.length === 0 || loading}
          className="btn-primary mt-4 w-full"
        >
          {loading ? "Analizando..." : "Analizar cartera"}
        </button>
      </section>

      {error && (
        <div className="rounded border border-error/40 bg-negative-subtle px-4 py-3 font-body-md text-body-md text-error">
          {error}
        </div>
      )}

      {result && (
        <>
          <section className="card p-5">
            <h2 className="mb-4 label-caps">Métricas de cartera</h2>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-5">
              <PortfolioMetric label="Sharpe Ratio" value={result.sharpe_ratio?.toFixed(2) ?? "—"} />
              <PortfolioMetric label="Volatilidad anual" value={fmtPct(result.annualized_volatility)} change={result.annualized_volatility != null && result.annualized_volatility > 0.2 ? "down" : "up"} />
              <PortfolioMetric label="Máx. Drawdown" value={fmtPct(result.max_drawdown)} change="down" />
              <PortfolioMetric label="Retorno total" value={fmtPct(result.total_return)} change={result.total_return != null && result.total_return >= 0 ? "up" : "down"} />
              <PortfolioMetric label="Retorno anual" value={fmtPct(result.annualized_return)} change={result.annualized_return != null && result.annualized_return >= 0 ? "up" : "down"} />
            </div>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 label-caps">Concentración</h2>
            <div className="grid grid-cols-3 gap-6">
              <PortfolioMetric label="Top holding" value={`${result.top_holding_pct?.toFixed(1) ?? "—"}%`} />
              <PortfolioMetric label="Top 3" value={`${result.top3_pct?.toFixed(1) ?? "—"}%`} />
              <PortfolioMetric label="HHI" value={result.hhi?.toFixed(2) ?? "—"} change={result.hhi != null && result.hhi > 0.25 ? "down" : "up"} />
            </div>
          </section>

          <div className="flex justify-end">
            <a
              href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}/reports/portfolio?holdings=${holdings.map((h) => `${h.ticker}:${h.weight}`).join(",")}`}
              className="btn-secondary"
            >
              Descargar informe PDF
            </a>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="card p-5">
              <h2 className="mb-4 label-caps">Asignación</h2>
              {pieData.length > 0 && (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={({ name, value }) => `${name} ${value.toFixed(0)}%`}
                      labelLine={{ stroke: "#767872" }}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: "#e8e6dc", border: "1px solid rgba(20,20,19,0.1)", borderRadius: 4, fontSize: 12 }}
                      labelStyle={{ color: "#464742" }}
                      formatter={(v: number) => `${v.toFixed(1)}%`}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="card overflow-hidden">
              <div className="card-header">
                <h2 className="label-caps">Holdings</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-paper-base">
                      <th className="label-caps px-4 py-2.5 text-left">Ticker</th>
                      <th className="label-caps px-4 py-2.5 text-left">Nombre</th>
                      <th className="label-caps px-4 py-2.5 text-right">Peso</th>
                      <th className="label-caps px-4 py-2.5 text-right">Riesgo</th>
                      <th className="label-caps px-4 py-2.5 text-right">Retorno</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-divider">
                    {result.holdings.map((h) => {
                      const returnPositive = h.contribution_return != null && h.contribution_return >= 0
                      const riskHigh = h.contribution_risk != null && h.contribution_risk > 0.15
                      return (
                        <tr key={h.ticker} className="transition-colors hover:bg-surface-container">
                          <td className="px-4 py-2.5 data-value-sm">{h.ticker}</td>
                          <td className="px-4 py-2.5 text-on-surface-variant">{h.name}</td>
                          <td className="px-4 py-2.5 text-right data-value-sm">{(h.weight * 100).toFixed(1)}%</td>
                          <td className={`px-4 py-2.5 text-right ${riskHigh ? "metric-down" : "data-value-sm"}`}>
                            {fmtPct(h.contribution_risk)}
                          </td>
                          <td className={`px-4 py-2.5 text-right ${returnPositive ? "metric-up" : "metric-down"}`}>
                            {fmtPct(h.contribution_return)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function PortfolioMetric({ label, value, change }: { label: string; value: string; change?: "up" | "down" }) {
  return (
    <div>
      <p className="label-caps">{label}</p>
      <p className={`mt-1.5 text-lg font-bold ${change === "up" ? "metric-up" : change === "down" ? "metric-down" : "data-value"}`}>
        {value}
      </p>
    </div>
  )
}
