"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { api, type AssetDetail, type AssetNews, type PortfolioResponse } from "@/lib/api"
import SearchBar from "@/components/SearchBar"
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area,
} from "recharts"

const MARKET_INDICES = ["^GSPC", "^IXIC", "^DJI"]
const INDEX_LABELS: Record<string, string> = {
  "^GSPC": "S&P 500",
  "^IXIC": "NASDAQ",
  "^DJI": "Dow Jones",
}
const INDEX_ICONS: Record<string, string> = {
  "^GSPC": "📈",
  "^IXIC": "📊",
  "^DJI": "🏛",
}

export default function Home() {
  const [indices, setIndices] = useState<AssetDetail[]>([])
  const [loadingIndices, setLoadingIndices] = useState(true)
  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null)
  const [marketNews, setMarketNews] = useState<AssetNews[]>([])

  useEffect(() => {
    async function load() {
      try {
        const data = await api.batchAssets(MARKET_INDICES)
        setIndices(data)
        const sp500 = data.find((a) => a.ticker === "^GSPC")
        if (sp500?.news) setMarketNews(sp500.news.slice(0, 5))
      } catch {
        setIndices([])
      } finally {
        setLoadingIndices(false)
      }
    }
    load()

    const stored = sessionStorage.getItem("portfolio_analysis")
    if (stored) {
      try {
        setPortfolio(JSON.parse(stored))
      } catch { /* ignore */ }
    }
  }, [])

  const mockChartData = Array.from({ length: 30 }, (_, i) => ({
    day: i + 1,
    value: 100 + Math.sin(i * 0.3) * 5 + i * 0.5,
  }))

  return (
    <div className="animate-fade-in space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">Resumen de mercado y cartera</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-2 rounded-lg border border-gray-800 bg-[#141b2d] px-3 py-1.5 text-xs text-gray-400">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            En vivo
          </span>
        </div>
      </header>

      <section className="card-glow p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-gray-400">Patrimonio neto total</p>
            <p className="mt-2 text-4xl font-bold text-gray-100">
              {portfolio
                ? `$${(portfolio.holdings || []).reduce((s, h) => s + (h.contribution_return || 0) * 10000, 10000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : "—"}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span className="metric-up text-sm font-semibold">+12.4%</span>
              <span className="text-xs text-gray-500">último mes</span>
            </div>
          </div>
          <div className="flex gap-1">
            {["1D", "1W", "1M", "YTD", "1Y", "Max"].map((p) => (
              <button
                key={p}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  p === "1M"
                    ? "bg-brand-600/20 text-brand-400"
                    : "text-gray-500 hover:bg-white/5 hover:text-gray-300"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6 h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={mockChartData}>
              <defs>
                <linearGradient id="valueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v.toFixed(0)}`} />
              <Tooltip
                contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: "#94a3b8" }}
                formatter={(value: number) => [`$${value.toFixed(2)}`, "Valor"]}
              />
              <Area type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} fill="url(#valueGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-gray-200">Mercado</h2>
        {loadingIndices ? (
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl border border-gray-800 bg-[#141b2d]" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {indices.map((idx) => {
              const isUp = idx.change_pct != null && idx.change_pct >= 0
              return (
                <Link key={idx.ticker} href={`/asset/${idx.ticker}`}>
                  <div className="card-glow group p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-lg">{INDEX_ICONS[idx.ticker] || "📊"}</span>
                      <span className={`badge ${isUp ? "badge-green" : "badge-red"}`}>
                        {isUp ? "▲" : "▼"} {idx.change_pct != null ? `${Math.abs(idx.change_pct * 100).toFixed(2)}%` : "—"}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-gray-400">{INDEX_LABELS[idx.ticker] || idx.ticker}</p>
                    <p className="mt-1 text-2xl font-bold text-gray-100">
                      {idx.price != null ? `$${idx.price.toFixed(2)}` : "—"}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {portfolio && (
        <section>
          <h2 className="mb-4 text-lg font-semibold text-gray-200">Resumen de cartera</h2>
          <div className="card-glow p-5">
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
              <MetricCard label="Sharpe Ratio" value={portfolio.sharpe_ratio?.toFixed(2) ?? "—"} />
              <MetricCard
                label="Volatilidad"
                value={portfolio.annualized_volatility != null ? `${(portfolio.annualized_volatility * 100).toFixed(1)}%` : "—"}
                trend={portfolio.annualized_volatility != null && portfolio.annualized_volatility > 0.2 ? "down" : "up"}
              />
              <MetricCard
                label="Máx. Drawdown"
                value={portfolio.max_drawdown != null ? `${(portfolio.max_drawdown * 100).toFixed(1)}%` : "—"}
                trend="down"
              />
              <MetricCard label="HHI (concentración)" value={portfolio.hhi?.toFixed(2) ?? "—"} />
            </div>
          </div>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-200">Acceso rápido</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <QuickCard
            href="/portfolio"
            icon="○"
            title="Mi cartera"
            description="Analiza riesgos y métricas de tu cartera"
            color="blue"
          />
          <QuickCard
            href="/news"
            icon="◎"
            title="Noticias"
            description="Noticias financieras con búsqueda semántica"
            color="green"
          />
          <QuickCard
            href="/compare"
            icon="⇄"
            title="Comparador"
            description="Compara activos lado a lado con gráficos"
            color="purple"
          />
          <QuickCard
            href="/asset/AAPL"
            icon="🔍"
            title="Buscar activos"
            description="Encuentra acciones, ETFs y criptos"
            color="amber"
          />
          <QuickCard
            href="/risk"
            icon="▲"
            title="Riesgos"
            description="Analiza concentración y correlación de cartera"
            color="red"
          />
          <QuickCard
            href="/chat"
            icon="✦"
            title="Asistente IA"
            description="Consulta sobre activos, cartera y noticias"
            color="indigo"
          />
        </div>
      </section>

      {marketNews.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-semibold text-gray-200">Noticias de mercado</h2>
          <div className="space-y-2">
            {marketNews.map((item, i) => (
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
                  <p className="mt-0.5 text-xs text-gray-500">{item.publisher}</p>
                </div>
                <span className="shrink-0 text-xs text-gray-600">→</span>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="mb-8">
        <SearchBar />
      </section>
    </div>
  )
}

function MetricCard({ label, value, trend }: { label: string; value: string; trend?: "up" | "down" }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className={`mt-1.5 text-lg font-bold ${trend === "up" ? "metric-up" : trend === "down" ? "metric-down" : "text-gray-100"}`}>
        {value}
      </p>
    </div>
  )
}

function QuickCard({ href, icon, title, description, color }: { href: string; icon: string; title: string; description: string; color: string }) {
  const gradients: Record<string, string> = {
    blue: "from-brand-500/20 to-brand-500/5",
    green: "from-green-500/20 to-green-500/5",
    purple: "from-purple-500/20 to-purple-500/5",
    amber: "from-amber-500/20 to-amber-500/5",
    red: "from-red-500/20 to-red-500/5",
    indigo: "from-indigo-500/20 to-indigo-500/5",
  }
  const borderColors: Record<string, string> = {
    blue: "hover:border-brand-500/40",
    green: "hover:border-green-500/40",
    purple: "hover:border-purple-500/40",
    amber: "hover:border-amber-500/40",
    red: "hover:border-red-500/40",
    indigo: "hover:border-indigo-500/40",
  }

  return (
    <Link href={href}>
      <div className={`card-glow group p-5 ${borderColors[color] || borderColors.blue}`}>
        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${gradients[color] || gradients.blue} mb-3 text-lg`}>
          {icon}
        </div>
        <h3 className="mb-1 text-sm font-semibold text-gray-200">{title}</h3>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
    </Link>
  )
}
