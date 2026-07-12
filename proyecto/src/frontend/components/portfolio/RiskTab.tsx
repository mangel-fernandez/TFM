"use client"

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { api, type RiskResponse } from "@/lib/api"
import { buildCorrelationLookup, getCorrelationValue } from "@/lib/risk-correlation"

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

  // Se completa con "holdings" (no solo con los pares) para que un activo sin
  // histórico suficiente siga apareciendo en la rejilla como fila/columna
  // vacía en vez de desaparecer silenciosamente.
  const corrLookup = buildCorrelationLookup(result.correlation_matrix)
  const corrTickers = holdings.map((h) => h.ticker)

  function corrCellColor(value: number): string {
    const intensity = Math.abs(value) / Math.max(maxCorr, 0.01)
    return value >= 0
      ? `rgba(46, 125, 50, ${0.08 + intensity * 0.15})`
      : `rgba(217, 119, 87, ${0.08 + intensity * 0.15})`
  }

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
          <div className="overflow-x-auto">
            <table className="text-xs" style={{ borderSpacing: 3, borderCollapse: "separate" }}>
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 bg-surface-container-lowest px-2 py-1" />
                  {corrTickers.map((colT) => (
                    <th key={colT} className="whitespace-nowrap px-2 py-1 font-medium text-on-surface-variant">
                      {colT}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {corrTickers.map((rowT) => (
                  <tr key={rowT}>
                    <th className="sticky left-0 z-10 whitespace-nowrap bg-surface-container-lowest px-2 py-1.5 text-left font-medium text-on-surface-variant">
                      {rowT}
                    </th>
                    {corrTickers.map((colT) => {
                      const value = getCorrelationValue(corrLookup, rowT, colT)
                      return (
                        <td
                          key={colT}
                          className={`rounded px-2 py-1.5 text-center ${rowT === colT ? "bg-surface-container-high font-semibold" : ""}`}
                          style={value != null && rowT !== colT ? { backgroundColor: corrCellColor(value) } : undefined}
                        >
                          {value != null ? (
                            <span className={rowT === colT ? "" : value >= 0 ? "text-positive" : "text-accent-terra"}>
                              {value.toFixed(2)}
                            </span>
                          ) : "—"}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
