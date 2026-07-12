"use client"

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { api, type RiskResponse } from "@/lib/api"

interface Props {
  holdings: { ticker: string; weight: number }[]
}

export default function RiskTab({ holdings }: Props) {
  const t = useTranslations("portfolio.risk")
  const [result, setResult] = useState<RiskResponse | null>(null)
  const [loading, setLoading] = useState(false)

  const holdingsKey = JSON.stringify(holdings)
  useEffect(() => {
    if (holdings.length < 2) return
    setLoading(true)
    api.riskAnalyze(holdings)
      .then(setResult)
      .catch(() => { })
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdingsKey])

  if (holdings.length < 2) {
    return <p className="text-on-surface-variant font-body-md p-4">{t("no_assets")}</p>
  }

  if (loading) return <p className="text-on-surface-variant p-4">{t("loading")}</p>

  if (!result) return null

  const maxCorr = Math.max(...result.correlation_matrix.map((c) => Math.abs(c.correlation)), 0)

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <h3 className="mb-3 label-caps">{t("summary_title")}</h3>
        <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">{result.summary}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: "HHI", value: result.hhi.toFixed(4) },
          { label: "Top holding", value: `${result.top_holding_pct}%` },
          { label: t("sectors_title"), value: String(result.num_sectors) },
        ].map((m) => (
          <div key={m.label} className="card p-4 text-center">
            <p className="label-caps">{m.label}</p>
            <p className="mt-2 data-value text-xl">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-3 label-caps">{t("exposure_title")}</h3>
          <div className="space-y-3">
            {result.sector_exposure.map((s) => (
              <div key={s.sector}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-on-surface-variant">{s.sector}</span>
                  <span className="data-value-sm">{s.exposure_pct}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
                  <div className="h-full rounded-full bg-accent-terra transition-all duration-500" style={{ width: `${s.exposure_pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="mb-3 label-caps">{t("corr_title")}</h3>
          {result.correlation_matrix.length === 0 ? (
            <p className="text-xs text-on-surface-variant">{t("corr_empty")}</p>
          ) : (
            <div className="space-y-2">
              {result.correlation_matrix.map((c) => {
                const intensity = Math.abs(c.correlation) / Math.max(maxCorr, 0.01)
                const isPositive = c.correlation >= 0
                return (
                  <div
                    key={`${c.asset_1}-${c.asset_2}`}
                    className="flex items-center justify-between rounded px-3 py-2 text-xs"
                    style={{
                      backgroundColor: isPositive
                        ? `rgba(46, 125, 50, ${0.08 + intensity * 0.15})`
                        : `rgba(217, 119, 87, ${0.08 + intensity * 0.15})`,
                    }}
                  >
                    <span className="font-medium text-on-surface">{c.asset_1} / {c.asset_2}</span>
                    <span className={isPositive ? "metric-up" : "metric-down"}>{c.correlation.toFixed(2)}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
