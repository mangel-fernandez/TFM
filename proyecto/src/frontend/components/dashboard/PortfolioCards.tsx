"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { api, type PortfolioOut } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { useTranslations } from "next-intl"

interface CardData {
  portfolio: PortfolioOut
  totalValue: number | null
  changeAmount: number | null
  changePct: number | null
  riskScore: number | null
}

async function buildCardData(p: PortfolioOut): Promise<CardData> {
  const base: CardData = { portfolio: p, totalValue: null, changeAmount: null, changePct: null, riskScore: null }
  try {
    const assets = await api.getPortfolioAssets(p.id)
    const valued = assets
      .map((a) => ({ symbol: a.symbol, value: (a.current_price ?? a.avg_buy_price ?? 0) * a.quantity }))
      .filter((v) => v.value > 0)
    const total = valued.reduce((s, v) => s + v.value, 0)
    if (total <= 0) return base
    base.totalValue = total

    // Risk score 0-10 a partir del HHI de concentración por valor
    const hhi = valued.reduce((s, v) => s + Math.pow(v.value / total, 2), 0)
    base.riskScore = Math.min(10, hhi * 10)

    try {
      const details = await api.batchAssets(valued.map((v) => v.symbol))
      const pctBySymbol = new Map(details.map((d) => [d.ticker, d.change_pct]))
      let change = 0
      let covered = 0
      for (const v of valued) {
        const cp = pctBySymbol.get(v.symbol)
        if (cp != null) {
          change += v.value * (cp / (1 + cp))
          covered += v.value
        }
      }
      if (covered > 0) {
        base.changeAmount = change
        base.changePct = change / (total - change)
      }
    } catch {
      // sin datos de cambio 24h — la card se muestra igualmente
    }
  } catch {
    // cartera sin datos valorables
  }
  return base
}

function formatMoney(value: number, currency: string): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency, maximumFractionDigits: 2 }).format(value)
}

export default function PortfolioCards() {
  const { user } = useAuth()
  const t = useTranslations("dashboard_home")
  const [cards, setCards] = useState<CardData[]>([])

  useEffect(() => {
    if (!user) {
      setCards([])
      return
    }
    api.listPortfolios()
      .then((data) => {
        const top = data.filter((p) => p.asset_count > 0).slice(0, 3)
        return Promise.all(top.map(buildCardData))
      })
      .then(setCards)
      .catch(() => { })
  }, [user])

  if (!user || cards.length === 0) return null

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-headline-md text-headline-md text-ink-primary">{t("portfolios_title")}</h2>
        <Link href="/portfolio" className="label-caps text-accent-terra hover:underline">
          {t("portfolios_new")}
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({ portfolio: p, totalValue, changeAmount, changePct, riskScore }) => {
          const positive = (changePct ?? 0) >= 0
          return (
            <Link key={p.id} href={`/portfolio?id=${p.id}`}>
              <div className="card group p-5 hover:ring-1 hover:ring-accent-terra/30 transition-all">
                <div className="flex items-start justify-between mb-1">
                  <div className="min-w-0">
                    <h3 className="font-headline-md text-ink-primary truncate" style={{ fontSize: "16px" }}>{p.name}</h3>
                    <p className="text-on-surface-variant text-xs truncate">
                      {p.description || t("assets_count", { count: p.asset_count })}
                    </p>
                  </div>
                  {p.is_default && (
                    <span className="label-caps text-accent-terra shrink-0 ml-2">{t("badge_principal")}</span>
                  )}
                </div>

                <p className="label-caps mt-4" style={{ opacity: 0.6 }}>{t("lbl_total_value")}</p>
                <div className="flex items-baseline gap-2">
                  <p className="data-value text-xl">
                    {totalValue != null ? formatMoney(totalValue, p.currency) : "—"}
                  </p>
                  {changePct != null && (
                    <span className={`text-xs font-semibold ${positive ? "metric-up" : "metric-down"}`}>
                      {positive ? "▲" : "▼"} {Math.abs(changePct * 100).toFixed(1)}%
                    </span>
                  )}
                </div>

                <div className="mt-4 flex items-end justify-between gap-4 border-t border-divider pt-3">
                  <div className="min-w-0">
                    <p className="label-caps" style={{ opacity: 0.6 }}>{t("lbl_change_24h")}</p>
                    <p className={`data-value-sm mt-1 ${changeAmount != null ? (positive ? "metric-up" : "metric-down") : "text-on-surface-variant"}`}>
                      {changeAmount != null
                        ? `${changeAmount >= 0 ? "+" : ""}${formatMoney(changeAmount, p.currency)}`
                        : "—"}
                    </p>
                  </div>
                  {riskScore != null && (
                    <div className="w-24 shrink-0">
                      <div className="flex items-center justify-between">
                        <p className="label-caps" style={{ opacity: 0.6 }}>{t("lbl_risk")}</p>
                        <span className="data-value-sm">{riskScore.toFixed(1)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-container-high">
                        <div
                          className={`h-full rounded-full ${riskScore >= 7 ? "bg-error" : riskScore >= 4 ? "bg-accent-terra" : "bg-positive"}`}
                          style={{ width: `${Math.max(8, riskScore * 10)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
