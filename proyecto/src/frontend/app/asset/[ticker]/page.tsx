"use client"

import { useEffect, useState } from "react"
import { api, type AssetDetail, type HistoryPoint } from "@/lib/api"
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts"

const PERIODS = [
  { label: "1M", value: "1mo" },
  { label: "3M", value: "3mo" },
  { label: "6M", value: "6mo" },
  { label: "1Y", value: "1y" },
  { label: "5Y", value: "5y" },
]

function fmt(n: number | null | undefined): string {
  if (n == null) return "—"
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toLocaleString()
}

export default function AssetPage({ params }: { params: { ticker: string } }) {
  const { ticker } = params
  const [detail, setDetail] = useState<AssetDetail | null>(null)
  const [history, setHistory] = useState<HistoryPoint[]>([])
  const [period, setPeriod] = useState("1y")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    Promise.all([
      api.assetDetail(ticker),
      api.assetHistory(ticker, period),
    ])
      .then(([d, h]) => {
        setDetail(d)
        setHistory(h)
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Error al cargar"))
      .finally(() => setLoading(false))
  }, [ticker, period])

  if (loading) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="h-24 animate-pulse rounded-xl border border-gray-800 bg-[#141b2d]" />
        <div className="h-64 animate-pulse rounded-xl border border-gray-800 bg-[#141b2d]" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-800/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
        {error}
      </div>
    )
  }

  if (!detail) return null

  const isUp = detail.change_pct != null && detail.change_pct >= 0

  return (
    <div className="animate-fade-in space-y-8">
      <header className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/15 text-lg font-bold text-brand-400">
              {ticker.charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-100">{detail.name}</h1>
              <p className="text-sm text-gray-500">
                {detail.ticker}
                {detail.type ? ` · ${detail.type.charAt(0).toUpperCase() + detail.type.slice(1)}` : ""}
                {detail.sector ? ` · ${detail.sector}` : ""}
              </p>
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-gray-100">
              {detail.price != null ? `${detail.price.toLocaleString()} ${detail.currency || ""}` : "—"}
            </span>
            {detail.change_pct != null && (
              <span className={`text-lg font-semibold ${isUp ? "metric-up" : "metric-down"}`}>
                {isUp ? "+" : ""}{detail.change_pct.toFixed(2)}%
              </span>
            )}
          </div>
        </div>
        <a
          href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}/reports/asset/${ticker}`}
          className="btn-secondary text-xs"
        >
          Informe PDF
        </a>
      </header>

      <section className="card-glow p-5">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          <AssetMetric label="Market Cap" value={fmt(detail.market_cap)} />
          <AssetMetric label="P/E Ratio" value={detail.pe_ratio?.toFixed(2) ?? "—"} />
          <AssetMetric label="Volumen" value={fmt(detail.volume)} />
          <AssetMetric label="Currency" value={detail.currency ?? "—"} />
          <AssetMetric label="52W Mín" value={detail.week_52_low != null ? `$${detail.week_52_low.toLocaleString()}` : "—"} change="down" />
          <AssetMetric label="52W Máx" value={detail.week_52_high != null ? `$${detail.week_52_high.toLocaleString()}` : "—"} change="up" />
          <AssetMetric label="Sector" value={detail.sector ?? "—"} />
          <AssetMetric label="Industria" value={detail.industry ?? "—"} />
        </div>
      </section>

      {history.length > 0 && (
        <section className="card-glow p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-300">Evolución del precio</h2>
            <div className="flex gap-1">
              {PERIODS.map((p) => (
                <button
                  key={p.value}
                  onClick={() => setPeriod(p.value)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    period === p.value
                      ? "bg-brand-600/20 text-brand-400"
                      : "text-gray-500 hover:bg-white/5 hover:text-gray-300"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={history}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="date"
                tickFormatter={(d) => d?.split("T")[0]?.slice(0, 7) ?? ""}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={["auto", "auto"]}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `$${v.toLocaleString()}`}
              />
              <Tooltip
                contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: "#94a3b8" }}
                formatter={(value: number) => [`$${value.toLocaleString()}`, "Cierre"]}
                labelFormatter={(label) => label?.split("T")[0] ?? ""}
              />
              <Line
                type="monotone"
                dataKey="close"
                stroke="#6366f1"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: "#6366f1" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </section>
      )}

      {detail.news && detail.news.length > 0 && (
        <section>
          <h2 className="mb-4 text-sm font-semibold text-gray-300">Noticias relacionadas</h2>
          <div className="space-y-2">
            {detail.news.map((item, i) => (
              <a
                key={i}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="card group flex items-start gap-4 p-4"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 text-sm">
                  📰
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-200 transition-colors group-hover:text-brand-400">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {item.publisher}
                    {item.published_date?.split("T")[0] ? ` · ${item.published_date.split("T")[0]}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-gray-600">→</span>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function AssetMetric({ label, value, change }: { label: string; value: string; change?: "up" | "down" }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className={`mt-1 text-sm font-semibold ${change === "up" ? "metric-up" : change === "down" ? "metric-down" : "text-gray-200"}`}>
        {value}
      </p>
    </div>
  )
}
