"use client"

import { useState } from "react"
import { api, type CompareResult } from "@/lib/api"
import SearchBar from "@/components/SearchBar"
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts"

const COLORS = ["#D97757", "#2e7d32", "#6366f1", "#EDA100", "#a78bfa", "#ec4899"]

export default function ComparePage() {
  const [tickers, setTickers] = useState<string[]>([])
  const [results, setResults] = useState<CompareResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Se eliminó tickerInput, se inyecta directo desde SearchBar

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
        <h1 className="font-headline-md text-headline-md text-ink-primary">Auditoría Competitiva</h1>
        <p className="mt-1 font-body-md text-body-md text-on-surface-variant max-w-3xl">
          Enfrenta directamente el rendimiento de mercado de hasta 6 activos en un Cuadrilátero Financiero. El sistema alinea automáticamente todas sus curvas cotizadas fijando un <strong>Punto Base 0%</strong> al principio del histórico, permitiéndote auditar transparentemente qué empresas acumulan realmente más ganancia porcentual y cuál se hunde.
        </p>
      </header>

      <section className="card p-6 overflow-visible shadow-sm">
        <h2 className="label-caps mb-4 pb-3 border-b border-divider text-ink-primary">Selecciona a los contrincantes ({tickers.length}/6)</h2>

        <div className="flex gap-4">
          <div className="flex-1 relative z-10 w-full max-w-2xl">
            <SearchBar onSelectAsset={(t) => { if (!tickers.includes(t) && tickers.length < 6) setTickers(prev => [...prev, t]) }} />
            <p className="mt-2 text-xs opacity-60 text-on-surface-variant">Puedes teclear abiertamente, por ejemplo "Apple" o "Monero", sin necesidad de aprenderte los tickers de memoria.</p>
          </div>
        </div>

        {tickers.length > 0 && (
          <div className="mt-6 flex flex-col sm:flex-row gap-4 items-stretch">
            <div className="flex-1 p-4 rounded-xl bg-surface-container/60 border border-divider/50">
              <div className="flex flex-col gap-3">
                <span className="label-caps opacity-60 block">Participantes a batir:</span>
                <div className="flex flex-wrap gap-2">
                  {tickers.map((t, i) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset"
                      style={{
                        backgroundColor: `${COLORS[i % COLORS.length]}10`,
                        color: COLORS[i % COLORS.length],
                        borderColor: `${COLORS[i % COLORS.length]}30`
                      }}
                    >
                      {t}
                      <button onClick={() => removeTicker(t)} className="opacity-60 hover:opacity-100 flex items-center justify-center p-0.5 rounded hover:bg-black/5"><span className="material-symbols-outlined text-[14px]">close</span></button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex shrink-0">
              <button
                onClick={compare}
                disabled={tickers.length < 2 || loading}
                className="btn-primary shadow-sm px-6 w-full sm:w-auto min-h-[3rem] h-full flex items-center justify-center"
              >
                {loading ? "Calculando algoritmos..." : "Lanzar Comparativa Definitiva"}
              </button>
            </div>
          </div>
        )}
      </section>

      {error && (
        <div className="rounded border border-error/40 bg-negative-subtle px-4 py-3 font-body-md text-body-md text-error">
          {error}
        </div>
      )}

      {results.length > 0 && (
        <>
          <section className="card overflow-hidden">
            <div className="card-header">
              <h2 className="label-caps">Datos comparativos</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-paper-base">
                    <th className="label-caps px-4 py-2.5 text-left">Ticker</th>
                    <th className="label-caps px-4 py-2.5 text-left">Nombre</th>
                    <th className="label-caps px-4 py-2.5 text-right">Precio</th>
                    <th className="label-caps px-4 py-2.5 text-right">Variación</th>
                    <th className="label-caps px-4 py-2.5 text-right">Market Cap</th>
                    <th className="label-caps px-4 py-2.5 text-right">P/E</th>
                    <th className="label-caps px-4 py-2.5 text-left">Sector</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {results.map((r) => {
                    const d = r.detail
                    const isUp = d?.change_pct != null && d.change_pct >= 0
                    return (
                      <tr key={r.ticker} className="transition-colors hover:bg-surface-container">
                        <td className="px-4 py-2.5 data-value-sm">{r.ticker}</td>
                        <td className="px-4 py-2.5 text-on-surface-variant">{d?.name ?? "—"}</td>
                        <td className="px-4 py-2.5 text-right data-value-sm">
                          {d?.price != null ? `$${d.price.toFixed(2)}` : "—"}
                        </td>
                        <td className={`px-4 py-2.5 text-right ${isUp ? "metric-up" : "metric-down"}`}>
                          {d?.change_pct != null ? `${isUp ? "+" : ""}${(d.change_pct * 100).toFixed(2)}%` : "—"}
                        </td>
                        <td className="px-4 py-2.5 text-right data-value-sm">
                          {d?.market_cap != null ? `$${(d.market_cap / 1e9).toFixed(2)}B` : "—"}
                        </td>
                        <td className="px-4 py-2.5 text-right data-value-sm">
                          {d?.pe_ratio?.toFixed(2) ?? "—"}
                        </td>
                        <td className="px-4 py-2.5 text-left text-on-surface-variant">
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
            <section className="card p-5">
              <h2 className="mb-4 label-caps">Rendimiento normalizado (Base 100)</h2>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#c7c7c0" />
                  <XAxis dataKey="index" tick={false} stroke="#767872" />
                  <YAxis domain={["auto", "auto"]} tickFormatter={(v) => `${v.toFixed(0)}`} tick={{ fill: "#464742", fontSize: 11 }} stroke="#767872" />
                  <Tooltip
                    contentStyle={{ background: "#e8e6dc", border: "1px solid rgba(20,20,19,0.1)", borderRadius: 4, fontSize: 12 }}
                    labelStyle={{ color: "#464742" }}
                    formatter={(v: number) => v.toFixed(1)}
                    labelFormatter={() => ""}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: "#464742" }} />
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
