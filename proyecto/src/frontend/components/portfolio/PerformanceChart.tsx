"use client"

import { useEffect, useMemo, useState } from "react"
import { api, type PortfolioAssetOut, type HistoryPoint } from "@/lib/api"
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts"

interface Props {
  assets: PortfolioAssetOut[]
  benchmark: string | null
}

const PERIODS = [
  { key: "6mo", label: "6M" },
  { key: "1y", label: "1A" },
] as const

interface ChartPoint {
  date: string
  Cartera: number
  [benchmark: string]: number | string
}

export default function PerformanceChart({ assets, benchmark }: Props) {
  const bench = benchmark || "SPY"
  const [period, setPeriod] = useState<string>("6mo")
  const [histories, setHistories] = useState<Map<string, HistoryPoint[]> | null>(null)
  const [loading, setLoading] = useState(false)

  const symbols = useMemo(
    () => assets.map((a) => a.symbol).filter((s, i, arr) => arr.indexOf(s) === i),
    [assets]
  )
  const symbolsKey = symbols.join(",")

  useEffect(() => {
    if (symbols.length === 0) return
    let cancelled = false
    setLoading(true)
    const tickers = [...symbols, bench]
    Promise.all(tickers.map((t) => api.assetHistory(t, period).catch(() => [] as HistoryPoint[])))
      .then((series) => {
        if (cancelled) return
        const map = new Map<string, HistoryPoint[]>()
        tickers.forEach((t, i) => map.set(t, series[i]))
        setHistories(map)
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbolsKey, bench, period])

  const { chartData, portfolioReturn, benchReturn } = useMemo(() => {
    const empty = { chartData: [] as ChartPoint[], portfolioReturn: null as number | null, benchReturn: null as number | null }
    if (!histories) return empty

    // Pesos por valor actual de cada activo
    const valued = assets.map((a) => ({
      symbol: a.symbol,
      value: (a.current_price ?? a.avg_buy_price ?? 0) * a.quantity,
    }))
    const total = valued.reduce((s, v) => s + v.value, 0)
    if (total <= 0) return empty
    const weights = new Map<string, number>()
    for (const v of valued) {
      weights.set(v.symbol, (weights.get(v.symbol) ?? 0) + v.value / total)
    }

    // Mapa fecha→cierre por ticker; el eje son las fechas comunes a todas las
    // series (las cripto cotizan también en fin de semana y desalinearían por índice)
    const closeMaps = new Map<string, Map<string, number>>()
    for (const [ticker, points] of histories) {
      const m = new Map<string, number>()
      for (const p of points) m.set(p.date.slice(0, 10), p.close)
      closeMaps.set(ticker, m)
    }
    const benchMap = closeMaps.get(bench)
    if (!benchMap || benchMap.size < 2) return empty

    const assetTickers = symbols.filter((s) => (closeMaps.get(s)?.size ?? 0) >= 2)
    if (assetTickers.length === 0) return empty

    const commonDates = [...benchMap.keys()]
      .filter((d) => assetTickers.every((t) => closeMaps.get(t)!.has(d)))
      .sort()
    if (commonDates.length < 2) return empty

    const first = commonDates[0]
    // Renormalizar pesos a los activos con histórico disponible
    const wSum = assetTickers.reduce((s, t) => s + (weights.get(t) ?? 0), 0)
    if (wSum <= 0) return empty

    const data: ChartPoint[] = commonDates.map((d) => {
      let acc = 0
      for (const t of assetTickers) {
        const m = closeMaps.get(t)!
        acc += ((weights.get(t) ?? 0) / wSum) * (m.get(d)! / m.get(first)!) * 100
      }
      return {
        date: d,
        Cartera: Number(acc.toFixed(2)),
        [bench]: Number(((benchMap.get(d)! / benchMap.get(first)!) * 100).toFixed(2)),
      }
    })

    const last = data[data.length - 1]
    return {
      chartData: data,
      portfolioReturn: (last.Cartera as number) - 100,
      benchReturn: (last[bench] as number) - 100,
    }
  }, [histories, assets, symbols, bench])

  if (symbols.length === 0) return null

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="label-caps">Evolución vs {bench}</h3>
          <p className="text-on-surface-variant text-xs mt-1">
            Rendimiento de tu cartera comparado con su índice de referencia. Ambas series parten de base 100 al inicio del periodo.
          </p>
        </div>
        <div className="flex gap-1">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`px-3 py-1 rounded text-xs transition-colors ${period === p.key
                  ? "bg-ink-primary text-paper-base font-bold"
                  : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <p className="text-on-surface-variant text-sm mt-4">Cargando histórico...</p>}

      {!loading && chartData.length > 0 && portfolioReturn != null && benchReturn != null && (
        <>
          <div className="mt-3 flex gap-6">
            <span className={`data-value-sm ${portfolioReturn >= 0 ? "metric-up" : "metric-down"}`}>
              Cartera {portfolioReturn >= 0 ? "+" : ""}{portfolioReturn.toFixed(1)}%
            </span>
            <span className={`data-value-sm ${benchReturn >= 0 ? "metric-up" : "metric-down"}`}>
              {bench} {benchReturn >= 0 ? "+" : ""}{benchReturn.toFixed(1)}%
            </span>
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => {
                    try {
                      const date = new Date(d)
                      if (period === "6mo") {
                        return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(date)
                      }
                      return new Intl.DateTimeFormat(undefined, { month: 'short', year: '2-digit' }).format(date)
                    } catch { return "" }
                  }}
                  tick={{ fontSize: 10 }}
                  minTickGap={48}
                />
                <YAxis tick={{ fontSize: 10 }} domain={["auto", "auto"]} />
                <Tooltip formatter={(v: number) => v.toFixed(1)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="Cartera" stroke="#D97757" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey={bench} stroke="#2e7d32" strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {!loading && histories && chartData.length === 0 && (
        <p className="text-on-surface-variant text-sm mt-4">
          No hay suficiente histórico para comparar esta cartera con {bench}.
        </p>
      )}
    </div>
  )
}
