"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { api, type AssetDetail, type HistoryPoint } from "@/lib/api"
import { useAuth } from "@/lib/auth/useAuth"
import { useCurrency } from "@/components/providers/CurrencyProvider"
import { useTranslations } from "next-intl"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"
import AssetLogo from "@/components/ui/AssetLogo"
import CreateAlertModal from "@/components/alerts/CreateAlertModal"
import { RequireAuthModal } from "@/components/auth/RequireAuthModal"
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

function fmt(n: number | null | undefined, numberLocale: string): string {
  if (n == null) return "—"
  if (Math.abs(n) >= 1_000_000_000) return `${formatNumber(n / 1_000_000_000, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}B`
  if (Math.abs(n) >= 1_000_000) return `${formatNumber(n / 1_000_000, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}M`
  if (Math.abs(n) >= 1_000) return `${formatNumber(n / 1_000, numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}K`
  return formatNumber(n, numberLocale)
}

export default function AssetPage() {
  const { ticker } = useParams<{ ticker: string }>()
  const { user } = useAuth()
  const { formatCurrency, currencySymbol } = useCurrency()
  const numberLocale = useNumberLocale()
  const t = useTranslations("asset_terminal")
  const [detail, setDetail] = useState<AssetDetail | null>(null)
  const [history, setHistory] = useState<HistoryPoint[]>([])
  const [period, setPeriod] = useState("1y")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [alertModalOpen, setAlertModalOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)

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
      .catch((e) => setError(e instanceof Error ? e.message : t("error_load")))
      .finally(() => setLoading(false))
  }, [ticker, period, t])

  if (loading) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="h-24 animate-pulse rounded card" />
        <div className="h-64 animate-pulse rounded card" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded border border-error/40 bg-negative-subtle px-4 py-3 font-body-md text-body-md text-error">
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
            <AssetLogo ticker={ticker} size={48} />
            <div>
              <h1 className="font-headline-md text-headline-md text-ink-primary">{detail.name}</h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                {detail.ticker}
                {detail.type ? ` · ${detail.type.charAt(0).toUpperCase() + detail.type.slice(1)}` : ""}
                {detail.sector ? ` · ${detail.sector}` : ""}
              </p>
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="data-value text-3xl">
              {detail.price != null ? formatCurrency(detail.price, 2) : "—"}
            </span>
            {detail.change_pct != null && (
              <span className={`text-lg font-semibold ${isUp ? "metric-up" : "metric-down"}`}>
                {isUp ? "+" : ""}{formatNumber(detail.change_pct, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => (user ? setAlertModalOpen(true) : setAuthModalOpen(true))}
            className="btn-secondary text-xs flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">notifications_active</span>
            {t("btn_create_alert")}
          </button>
          <a
            href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}/reports/asset/${ticker}`}
            className="btn-secondary text-xs flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">picture_as_pdf</span>
            {t("btn_pdf_report")}
          </a>
        </div>
      </header>

      <CreateAlertModal
        open={alertModalOpen}
        symbol={detail.ticker}
        currentPrice={detail.price}
        onClose={() => setAlertModalOpen(false)}
      />
      <RequireAuthModal
        isOpen={authModalOpen}
        context="create_alert"
        onClose={() => setAuthModalOpen(false)}
      />

      <section className="card p-5">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          <AssetMetric label={t("market_cap")} value={fmt(detail.market_cap, numberLocale)} />
          <AssetMetric label={t("pe_ratio")} value={detail.pe_ratio != null ? formatNumber(detail.pe_ratio, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"} />
          <AssetMetric label={t("volume")} value={fmt(detail.volume, numberLocale)} />
          <AssetMetric label={t("currency")} value={detail.currency ?? "—"} />
          <AssetMetric label={t("52w_low")} value={detail.week_52_low != null ? formatCurrency(detail.week_52_low, 2) : "—"} change="down" />
          <AssetMetric label={t("52w_high")} value={detail.week_52_high != null ? formatCurrency(detail.week_52_high, 2) : "—"} change="up" />
          <AssetMetric label={t("sector")} value={detail.sector ?? "—"} />
          <AssetMetric label={t("industry")} value={detail.industry ?? "—"} />
        </div>
      </section>

      {history.length > 0 && (
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="label-caps">{t("price_evolution")}</h2>
            <div className="flex gap-1">
              {PERIODS.map((p) => (
                <button
                  key={p.value}
                  onClick={() => setPeriod(p.value)}
                  className={`rounded px-3 py-1 text-xs font-medium transition-colors ${period === p.value
                    ? "bg-accent-terra/20 text-accent-terra"
                    : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                    }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={history} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#c7c7c0" />
              <XAxis
                dataKey="date"
                tickFormatter={(d) => {
                  try {
                    const date = new Date(d)
                    if (period === "1mo" || period === "3mo") {
                      return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(date)
                    }
                    return new Intl.DateTimeFormat(undefined, { month: 'short', year: '2-digit' }).format(date)
                  } catch { return "" }
                }}
                minTickGap={40}
                tick={{ fontSize: 11, fill: "#464742" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={["auto", "auto"]}
                width={65}
                tick={{ fontSize: 11, fill: "#464742" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => new Intl.NumberFormat(numberLocale, { maximumFractionDigits: 2 }).format(v)}
                label={{ value: currencySymbol, position: 'top', offset: 10, fill: "#D97757", fontSize: 14, fontWeight: "bold" }}
              />
              <Tooltip
                contentStyle={{ background: "#e8e6dc", border: "1px solid rgba(20,20,19,0.1)", borderRadius: 4, fontSize: 12 }}
                labelStyle={{ color: "#464742" }}
                formatter={(value: number) => [formatCurrency(value, 2), t("tooltip_close")]}
                labelFormatter={(label) => label?.split("T")[0] ?? ""}
              />
              <Line
                type="monotone"
                dataKey="close"
                stroke="#D97757"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: "#D97757" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </section>
      )}

      {detail.news && detail.news.length > 0 && (
        <section>
          <h2 className="mb-4 label-caps">{t("related_news")}</h2>
          <div className="space-y-2">
            {detail.news.map((item, i) => (
              <a
                key={i}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="card group flex items-start gap-4 p-4"
              >
                <span className="material-symbols-outlined text-accent-terra text-[20px] mt-0.5 shrink-0">article</span>
                <div className="min-w-0 flex-1">
                  <p className="font-body-md text-body-md text-ink-primary transition-colors group-hover:text-accent-terra">
                    {item.title}
                  </p>
                  <p className="mt-0.5 label-caps" style={{ opacity: 0.6 }}>
                    {item.publisher}
                    {item.published_date?.split("T")[0] ? ` · ${item.published_date.split("T")[0]}` : ""}
                  </p>
                </div>
                <span className="material-symbols-outlined text-outline text-[16px] shrink-0">arrow_forward</span>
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
      <p className="label-caps">{label}</p>
      <p className={`mt-1 text-sm font-semibold ${change === "up" ? "metric-up" : change === "down" ? "metric-down" : "data-value-sm"}`}>
        {value}
      </p>
    </div>
  )
}
