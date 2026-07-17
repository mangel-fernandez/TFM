"use client"

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"
import { api, type RiskResponse } from "@/lib/api"
import {
  buildCorrelationLookup, getCorrelationValue,
  computeAverageCorrelation, findExtremeCorrelationPairs,
} from "@/lib/risk-correlation"

interface Props {
  holdings: { ticker: string; weight: number }[]
}

export default function RiskTab({ holdings }: Props) {
  const t = useTranslations("portfolio.risk")
  const numberLocale = useNumberLocale()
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
  const avgCorr = computeAverageCorrelation(result.correlation_matrix)
  const { highest: highestCorr, lowest: lowestCorr } = findExtremeCorrelationPairs(result.correlation_matrix)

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

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "HHI", value: formatNumber(result.hhi, numberLocale, { minimumFractionDigits: 4, maximumFractionDigits: 4 }) },
          { label: "Top holding", value: `${formatNumber(result.top_holding_pct, numberLocale)}%` },
          { label: t("sectors_title"), value: String(result.num_sectors) },
          { label: t("avg_corr_title"), value: avgCorr != null ? formatNumber(avgCorr, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—" },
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
          <>
            <div className="flex flex-wrap items-start gap-6">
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
                                  {formatNumber(value, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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

              {/* Leyenda de color: aprovecha el hueco que deja la tabla en
                  carteras con pocos activos, en vez de dejarlo en blanco. */}
              <div className="hidden md:flex gap-2 shrink-0" style={{ minHeight: 140 }}>
                <div
                  className="w-3 rounded-full"
                  style={{ background: "linear-gradient(to bottom, rgba(46,125,50,0.85), rgba(46,125,50,0.1) 48%, rgba(217,119,87,0.1) 52%, rgba(217,119,87,0.85))" }}
                />
                <div className="flex flex-col justify-between py-0.5 text-[10px] text-on-surface-variant">
                  <span>{t("corr_legend_high")}</span>
                  <span>{t("corr_legend_mid")}</span>
                  <span>{t("corr_legend_low")}</span>
                </div>
              </div>
            </div>

            {(highestCorr || lowestCorr) && (
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs">
                {highestCorr && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-on-surface-variant">{t("corr_highest_label")}:</span>
                    <span className="font-medium text-positive">
                      {highestCorr.asset_1}–{highestCorr.asset_2} ({formatNumber(highestCorr.correlation, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                    </span>
                  </div>
                )}
                {lowestCorr && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-on-surface-variant">{t("corr_lowest_label")}:</span>
                    <span className={`font-medium ${lowestCorr.correlation < 0 ? "text-accent-terra" : "text-positive"}`}>
                      {lowestCorr.asset_1}–{lowestCorr.asset_2} ({formatNumber(lowestCorr.correlation, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                    </span>
                  </div>
                )}
              </div>
            )}

            <p className="mt-3 text-[11px] leading-relaxed text-on-surface-variant">{t("corr_legend_hint")}</p>
          </>
        )}
      </div>

      <div className="card p-5">
        <h3 className="mb-3 label-caps">{t("profile_why_title")}</h3>
        <div className="space-y-3 text-sm leading-relaxed text-on-surface-variant">
          <p>{t("profile_why_p1")}</p>
          <p>{t("profile_why_p2")}</p>

          <div>
            <h4 className="mb-1 font-semibold text-ink-primary">{t("profile_why_calc_title")}</h4>
            <p>{t("profile_why_calc_intro")}</p>
            <ul className="mt-2 list-inside list-disc space-y-1.5">
              <li><strong className="text-ink-primary">{t("profile_why_item1_title")}:</strong> {t("profile_why_item1_body")}</li>
              <li><strong className="text-ink-primary">{t("profile_why_item2_title")}:</strong> {t("profile_why_item2_body")}</li>
              <li><strong className="text-ink-primary">{t("profile_why_item3_title")}:</strong> {t("profile_why_item3_body")}</li>
            </ul>
          </div>

          <div>
            <h4 className="mb-1 font-semibold text-ink-primary">{t("profile_why_compliance_title")}</h4>
            <p>{t("profile_why_compliance_intro")}</p>
            <ul className="mt-2 list-inside list-disc space-y-1.5">
              <li><strong className="text-ink-primary">{t("profile_why_item4_title")}:</strong> {t("profile_why_item4_body")}</li>
            </ul>
          </div>

          <p>{t("profile_why_summary")}</p>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="mb-3 label-caps">{t("corr_why_title")}</h3>
        <div className="space-y-3 text-sm leading-relaxed text-on-surface-variant">
          <p>{t("corr_why_p1")}</p>

          <div>
            <h4 className="mb-1 font-semibold text-ink-primary">{t("corr_why_scale_title")}</h4>
            <p>{t("corr_why_scale_intro")}</p>
            <ul className="mt-2 list-inside list-disc space-y-1.5">
              <li><strong className="text-ink-primary">{t("corr_why_scale_pos_title")}:</strong> {t("corr_why_scale_pos_body")}</li>
              <li><strong className="text-ink-primary">{t("corr_why_scale_zero_title")}:</strong> {t("corr_why_scale_zero_body")}</li>
              <li><strong className="text-ink-primary">{t("corr_why_scale_neg_title")}:</strong> {t("corr_why_scale_neg_body")}</li>
            </ul>
          </div>

          <div>
            <h4 className="mb-1 font-semibold text-ink-primary">{t("corr_why_portfolio_title")}</h4>
            <p>{t("corr_why_portfolio_intro")}</p>
            <ul className="mt-2 list-inside list-disc space-y-1.5">
              <li><strong className="text-ink-primary">{t("corr_why_scenario1_title")}</strong> {t("corr_why_scenario1_body")}</li>
              <li><strong className="text-ink-primary">{t("corr_why_scenario2_title")}</strong> {t("corr_why_scenario2_body")}</li>
              <li><strong className="text-ink-primary">{t("corr_why_scenario3_title")}</strong> {t("corr_why_scenario3_body")}</li>
            </ul>
          </div>

          <p>{t("corr_why_summary")}</p>
        </div>
      </div>
    </div>
  )
}
