"use client"

import { useState } from "react"
import { api, type CompareResult } from "@/lib/api"
import SearchBar from "@/components/SearchBar"
import { MifidBadge } from "@/components/DataBadge"
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts"
import { useTranslations } from "next-intl"
import { useCurrency } from "@/components/providers/CurrencyProvider"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"

const COLORS = ["#D97757", "#2e7d32", "#6366f1", "#EDA100", "#a78bfa", "#ec4899"]

export default function ComparePage() {
  const { formatCurrency, currencySymbol } = useCurrency()
  const numberLocale = useNumberLocale()
  const t = useTranslations("headers")
  const c = useTranslations("compare")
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
      <header className="flex items-start md:items-center justify-between flex-col md:flex-row gap-4">
        <div className="flex items-baseline gap-2 flex-wrap">
          <h1 className="font-headline-md text-headline-md text-ink-primary">{t("compare_title")}</h1>
          <span className="text-on-surface-variant font-body-md text-body-md">{t("compare_subtitle")}</span>
        </div>
        <MifidBadge />
      </header>

      <div className="card p-5 bg-neutral-warn-subtle border-status-gold/20">
        <p className="font-body-md text-on-surface-variant text-ink-primary">
          {c("description")}
        </p>
      </div>

      <section className="card p-6 overflow-visible shadow-sm">
        <h2 className="label-caps mb-4 pb-3 border-b border-divider text-ink-primary">{c("select")} ({tickers.length}/6)</h2>

        <div className="flex flex-col sm:flex-row gap-4 items-start relative z-10">
          <div className="flex-1 w-full max-w-xl">
            <SearchBar onSelectAsset={(t) => { if (!tickers.includes(t) && tickers.length < 6) setTickers(prev => [...prev, t]) }} />
            <p className="mt-2 text-xs opacity-60 text-on-surface-variant">{c("hint")}</p>
          </div>

          <button
            className="btn-primary w-full sm:w-auto h-[42px] px-8 shrink-0 flex items-center justify-center gap-2"
            onClick={compare}
            disabled={tickers.length < 2 || loading}
          >
            {loading ? <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span> : <span className="material-symbols-outlined text-[18px]">query_stats</span>}
            {loading ? c("calculating") : c("launch")}
          </button>
        </div>

        {tickers.length > 0 && (
          <div className="mt-6 p-4 rounded-xl bg-surface-container/60 border border-divider/50 relative z-0">
            <div className="flex flex-col gap-3">
              <span className="label-caps opacity-60 block">{c("opponents")}</span>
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
              <h2 className="label-caps">{c("data_table")}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm table-fixed">
                <thead>
                  <tr className="bg-paper-base">
                    <th className="w-[12%] label-caps px-4 py-2.5 text-left">Ticker</th>
                    <th className="w-[20%] label-caps px-4 py-2.5 text-left">Nombre</th>
                    <th className="w-[14%] label-caps px-4 py-2.5 text-right">Precio</th>
                    <th className="w-[14%] label-caps px-4 py-2.5 text-right">Variación</th>
                    <th className="w-[15%] label-caps px-4 py-2.5 text-right">Market Cap</th>
                    <th className="w-[10%] label-caps px-4 py-2.5 text-right">P/E</th>
                    <th className="w-[15%] label-caps px-4 py-2.5 text-left">Sector</th>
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
                        <td className="px-4 py-2.5">
                          <div className="flex items-center justify-end w-full data-value-sm">
                            {d?.price != null ? formatCurrency(d.price, 2) : "—"}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className={`flex items-center justify-end w-full font-medium ${isUp ? "metric-up" : "metric-down"}`}>
                            {d?.change_pct != null ? `${isUp ? "+" : ""}${formatNumber(d.change_pct * 100, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%` : "—"}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center justify-end w-full data-value-sm">
                            {d?.market_cap != null ? `${formatCurrency(d.market_cap / 1e9, 2)}B` : "—"}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center justify-end w-full data-value-sm">
                            {d?.pe_ratio != null ? formatNumber(d.pe_ratio, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}
                          </div>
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
                  <YAxis
                    domain={["auto", "auto"]}
                    tickFormatter={(v) => formatNumber(v, numberLocale, { maximumFractionDigits: 0 })}
                    tick={{ fill: "#464742", fontSize: 11 }}
                    stroke="#767872"
                    label={{ value: currencySymbol, position: 'top', offset: 10, fill: "#D97757", fontSize: 14, fontWeight: "bold" }}
                  />
                  <Tooltip
                    contentStyle={{ background: "#e8e6dc", border: "1px solid rgba(20,20,19,0.1)", borderRadius: 4, fontSize: 12 }}
                    labelStyle={{ color: "#464742" }}
                    formatter={(v: number) => formatNumber(v, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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

          <section className="card p-5">
            <h2 className="mb-3 label-caps">{c("compare_why_title")}</h2>
            <div className="space-y-3 text-sm leading-relaxed text-on-surface-variant">
              <p>{c("compare_why_p1")}</p>
              <p>{c("compare_why_p2")}</p>

              <div>
                <h3 className="mb-1 font-semibold text-ink-primary">{c("compare_why_calc_title")}</h3>
                <p>{c("compare_why_calc_intro")}</p>
                <ul className="mt-2 list-inside list-disc space-y-1.5">
                  <li><strong className="text-ink-primary">{c("compare_why_item1_title")}:</strong> {c("compare_why_item1_body")}</li>
                  <li><strong className="text-ink-primary">{c("compare_why_item2_title")}:</strong> {c("compare_why_item2_body")}</li>
                  <li><strong className="text-ink-primary">{c("compare_why_item3_title")}:</strong> {c("compare_why_item3_body")}</li>
                </ul>
              </div>

              <div>
                <h3 className="mb-1 font-semibold text-ink-primary">{c("compare_why_compliance_title")}</h3>
                <p>{c("compare_why_compliance_intro")}</p>
                <ul className="mt-2 list-inside list-disc space-y-1.5">
                  <li><strong className="text-ink-primary">{c("compare_why_item4_title")}:</strong> {c("compare_why_item4_body")}</li>
                </ul>
              </div>

              <p>{c("compare_why_summary")}</p>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
