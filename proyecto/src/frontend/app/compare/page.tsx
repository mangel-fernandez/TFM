"use client"

import { useState } from "react"
import { api, type CompareResult } from "@/lib/api"
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts"

const COLORS = ["#6366f1", "#22c55e", "#ef4444", "#f59e0b", "#a78bfa", "#ec4899"]

export default function ComparePage() {
  const [tickerInput, setTickerInput] = useState("")
  const [tickers, setTickers] = useState<string[]>([])
  const [results, setResults] = useState<CompareResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addTicker = () => {
    const t = tickerInput.trim().toUpperCase()
    if (!t || tickers.includes(t) || tickers.length >= 6) return
    setTickers((prev) => [...prev, t])
    setTickerInput("")
  }

  const removeTicker = (t: string) => {
    setTickers((prev) => prev.filter((x) => x !== t))
  }

  const compare = async () => {
    if (tickers.length < 2) return
    setLoading(true)
    setError(null)
    setResults([])
    try {
      const data = await api.compareAssets(tickers, "1y")
      setResults(data.results)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al comparar")
    } finally {
      setLoading(false)
    }
  }

  const chartData: Record<string, number>[] = []
  if (results.length > 0) {
    const maxLen = Math.max(...results.map((r) => r.history.length))
    for (let i = 0; i < maxLen; i++) {
      const point: Record<string, number> = { index: i }
      for (const r of results) {
        const firstClose = r.history[0]?.close
        const currentClose = r.history[i]?.close
        if (firstClose && currentClose && firstClose > 0) {
          point[r.ticker] = (currentClose / firstClose) * 100
        }
      }
      chartData.push(point)
    }
  }

  return (
    <div className="animate-fade-in space-y-8">
      <header>
        <h1 className="text-2xl font-bold text-gray-100">Comparador de activos</h1>
        <p className="mt-1 text-sm text-gray-500">Compara rendimiento de hasta 6 activos</p>
      </header>

      <section className="card-glow p-5">
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={tickerInput}
            onChange={(e) => setTickerInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTicker()}
            placeholder="Ticker (ej: AAPL)"
            className="input flex-1"
          />
          <button onClick={addTicker} disabled={!tickerInput.trim() || tickers.length >= 6} className="btn-secondary">
            Añadir
          </button>
          <button onClick={compare} disabled={tickers.length < 2 || loading} className="btn-primary">
            {loading ? "Cargando..." : "Comparar"}
          </button>
        </div>

        {tickers.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {tickers.map((t, i) => (
              <span
                key={t}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
                style={{
                  backgroundColor: `${COLORS[i % COLORS.length]}20`,
                  color: COLORS[i % COLORS.length],
                }}
              >
                {t}
                <button onClick={() => removeTicker(t)} className="opacity-60 hover:opacity-100">&times;</button>
              </span>
            ))}
          </div>
        )}
      </section>

      {error && (
        <div className="rounded-lg border border-red-800/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {results.length > 0 && (
        <>
          <section className="card-glow overflow-hidden">
            <div className="border-b border-gray-800/60 px-5 py-3">
              <h2 className="text-sm font-semibold text-gray-300">Datos comparativos</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#0f172a] text-xs font-semibold text-gray-500">
                    <th className="px-4 py-2.5 text-left">Ticker</th>
                    <th className="px-4 py-2.5 text-left">Nombre</th>
                    <th className="px-4 py-2.5 text-right">Precio</th>
                    <th className="px-4 py-2.5 text-right">Variación</th>
                    <th className="px-4 py-2.5 text-right">Market Cap</th>
                    <th className="px-4 py-2.5 text-right">P/E</th>
                    <th className="px-4 py-2.5 text-left">Sector</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60">
                  {results.map((r, i) => {
                    const d = r.detail
                    const isUp = d?.change_pct != null && d.change_pct >= 0
                    return (
                      <tr key={r.ticker} className="transition-colors hover:bg-white/[0.02]">
                        <td className="px-4 py-2.5 font-medium text-gray-200">{r.ticker}</td>
                        <td className="px-4 py-2.5 text-gray-400">{d?.name ?? "—"}</td>
                        <td className="px-4 py-2.5 text-right text-gray-300">
                          {d?.price != null ? `$${d.price.toFixed(2)}` : "—"}
                        </td>
                        <td className={`px-4 py-2.5 text-right ${isUp ? "metric-up" : "metric-down"}`}>
                          {d?.change_pct != null ? `${isUp ? "+" : ""}${(d.change_pct * 100).toFixed(2)}%` : "—"}
                        </td>
                        <td className="px-4 py-2.5 text-right text-gray-300">
                          {d?.market_cap != null ? `$${(d.market_cap / 1e9).toFixed(2)}B` : "—"}
                        </td>
                        <td className="px-4 py-2.5 text-right text-gray-300">
                          {d?.pe_ratio?.toFixed(2) ?? "—"}
                        </td>
                        <td className="px-4 py-2.5 text-left text-gray-500">
                          {d?.sector ?? "—"}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {chartData.length > 0 && (
            <section className="card-glow p-5">
              <h2 className="mb-4 text-sm font-semibold text-gray-300">Rendimiento normalizado (Base 100)</h2>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="index" tick={false} stroke="#475569" />
                  <YAxis domain={["auto", "auto"]} tickFormatter={(v) => `${v.toFixed(0)}`} tick={{ fill: "#64748b", fontSize: 11 }} stroke="#475569" />
                  <Tooltip
                    contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12 }}
                    labelStyle={{ color: "#94a3b8" }}
                    formatter={(v: number) => v.toFixed(1)}
                    labelFormatter={() => ""}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: "#94a3b8" }} />
                  {results.map((r, i) => (
                    <Line
                      key={r.ticker}
                      type="monotone"
                      dataKey={r.ticker}
                      stroke={COLORS[i % COLORS.length]}
                      strokeWidth={2}
                      dot={false}
                      name={r.ticker}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </section>
          )}
        </>
      )}
    </div>
  )
}
