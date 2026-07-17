"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"
import { api, type AssetNews, type PortfolioResponse } from "@/lib/api"
import { RiskBadge } from "@/components/RiskBadge"
import { MifidBadge } from "@/components/DataBadge"
import MarketMonitor from "@/components/dashboard/MarketMonitor"
import WatchlistSection from "@/components/dashboard/WatchlistSection"
import PortfolioCards from "@/components/dashboard/PortfolioCards"
import { useAuth } from "@/lib/auth"
import { useTranslations } from "next-intl"
import LandingPage from "@/components/LandingPage"

export default function Home() {
  const { user, isLoading } = useAuth()
  const d = useTranslations("dashboard")
  const t = useTranslations("dashboard_home")
  const m = useTranslations("metrics")
  const numberLocale = useNumberLocale()
  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null)
  const [portfolioName, setPortfolioName] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [marketNews, setMarketNews] = useState<AssetNews[]>([])
  const [isGuest, setIsGuest] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.location.search.includes("guest=true")) {
        sessionStorage.setItem("guest_mode", "true")
        setIsGuest(true)
      } else if (sessionStorage.getItem("guest_mode") === "true") {
        setIsGuest(true)
      }
    }
    setMounted(true)

    api.marketOverview()
      .then((data) => {
        const spy = data.indices.find((i) => i.ticker === "SPY")
        if (spy) {
          api.assetDetail("SPY")
            .then((d) => { if (d?.news) setMarketNews(d.news.slice(0, 5)) })
            .catch(() => { })
        }
      })
      .catch(() => { })

    // Placeholder mientras llega el análisis fresco (o resultado de simulación anónima)
    const stored = sessionStorage.getItem("portfolio_analysis")
    if (stored) {
      try { setPortfolio(JSON.parse(stored)) } catch { /* ignore */ }
      setPortfolioName(sessionStorage.getItem("portfolio_analysis_name"))
    }
  }, [])

  // Análisis de la cartera principal, ponderada por valor actual de cada posición
  const analyzeDefaultPortfolio = useCallback(async () => {
    if (!user) return
    setAnalyzing(true)
    try {
      const portfolios = await api.listPortfolios()
      const defaultP = portfolios.find((p) => p.is_default) || portfolios[0]
      if (!defaultP || defaultP.asset_count === 0) return
      const assets = await api.getPortfolioAssets(defaultP.id)
      const valued = assets.map((a) => ({
        ticker: a.symbol,
        value: (a.current_price ?? a.avg_buy_price ?? 0) * a.quantity,
      }))
      const total = valued.reduce((s, v) => s + v.value, 0)
      if (total <= 0) return
      const holdings = valued.map((v) => ({ ticker: v.ticker, weight: v.value / total }))
      const result = await api.analyzePortfolio(holdings)
      setPortfolio(result)
      setPortfolioName(defaultP.name)
      sessionStorage.setItem("portfolio_analysis", JSON.stringify(result))
      sessionStorage.setItem("portfolio_analysis_name", defaultP.name)
    } catch {
      // se mantiene el placeholder si lo había
    } finally {
      setAnalyzing(false)
    }
  }, [user])

  useEffect(() => {
    if (!user) {
      setPortfolio(null)
      setPortfolioName(null)
      sessionStorage.removeItem("portfolio_analysis")
      sessionStorage.removeItem("portfolio_analysis_name")
    } else {
      analyzeDefaultPortfolio()
    }
  }, [user, analyzeDefaultPortfolio])

  if (isLoading || !mounted) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-accent-terra border-t-transparent animate-spin opacity-50" />
      </div>
    )
  }

  if (!user && !isGuest) {
    return <LandingPage />
  }

  return (
    <div className="animate-fade-in space-y-8">
      <header className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h1 className="font-headline-md text-headline-md text-ink-primary">{d("title")}</h1>
          <span className="text-on-surface-variant font-body-md text-body-md">— {d("title")}</span>
        </div>
        <MifidBadge />
      </header>

      <MarketMonitor />

      <WatchlistSection isAuthenticated={!!user} />

      {/* Portfolio cards (F-022 R-008) */}
      <PortfolioCards />

      {/* Portfolio summary */}
      {portfolio && (
        <section>
          <h2 className="font-headline-md text-headline-md text-ink-primary mb-4">
            {t("summary_title")}
          </h2>
          <div className="card">
            <div className="card-header flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-headline-md text-headline-md text-ink-primary">
                  {portfolioName ? `${t("metrics")} — ${portfolioName}` : t("metrics")}
                </span>
                {user && (
                  <button
                    onClick={analyzeDefaultPortfolio}
                    disabled={analyzing}
                    aria-label="Recalcular análisis"
                    title="Recalcular con los datos actuales de tu cartera principal"
                    className="text-on-surface-variant hover:text-ink-primary disabled:opacity-40 transition-colors"
                  >
                    <span className={`material-symbols-outlined text-[18px] ${analyzing ? "animate-spin" : ""}`}>refresh</span>
                  </button>
                )}
              </div>
              {portfolio.hhi != null && (
                <RiskBadge level={portfolio.hhi < 0.15 ? "ok" : portfolio.hhi < 0.25 ? "warn" : "high"} />
              )}
            </div>
            <div className="p-6 grid grid-cols-2 gap-6 md:grid-cols-4">
              <MetricCard
                label="Sharpe Ratio"
                value={portfolio.sharpe_ratio != null ? formatNumber(portfolio.sharpe_ratio, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}
                rawValue={portfolio.sharpe_ratio ?? null}
                legend={
                  portfolio.risk_free_rate != null
                    ? `Retorno frente a riesgo. >1 es excelente. ${m("sharpe_vs_rf", { rate: `${formatNumber(portfolio.risk_free_rate * 100, numberLocale, { maximumFractionDigits: 2 })}%` })}`
                    : "Retorno frente a riesgo. >1 es excelente."
                }
              />
              <MetricCard
                label={m("sortino_label")}
                value={portfolio.sortino_ratio != null ? formatNumber(portfolio.sortino_ratio, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}
                rawValue={portfolio.sortino_ratio ?? null}
                legend={m("sortino_legend")}
              />
              <MetricCard
                label={m("var_label")}
                value={portfolio.var_95 != null ? `${formatNumber(portfolio.var_95 * 100, numberLocale, { maximumFractionDigits: 2 })}%` : "—"}
                rawValue={portfolio.var_95 ?? null}
                legend={m("var_legend")}
              />
              <MetricCard
                label="Volatilidad"
                value={portfolio.annualized_volatility != null ? `${formatNumber(portfolio.annualized_volatility * 100, numberLocale, { maximumFractionDigits: 1 })}%` : "—"}
                rawValue={portfolio.annualized_volatility ?? null}
                legend="Fluctuación anual estimada."
              />
              <MetricCard
                label="Máx. Drawdown"
                value={portfolio.max_drawdown != null ? `${formatNumber(portfolio.max_drawdown * 100, numberLocale, { maximumFractionDigits: 1 })}%` : "—"}
                rawValue={portfolio.max_drawdown ?? null}
                legend="Peor caída libre desde el pico histórico."
              />
              <MetricCard
                label="HHI"
                value={portfolio.hhi != null ? formatNumber(portfolio.hhi, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}
                rawValue={portfolio.hhi ?? null}
                legend="Concentración. <0.15 significa bien diversificado."
              />
            </div>
          </div>
        </section>
      )}

      {/* Quick access */}
      <section>
        <h2 className="font-headline-md text-headline-md text-ink-primary mb-4">{t("quick_access")}</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <QuickCard href="/portfolio" icon="pie_chart" title={t("quick_portfolio_title")} description={t("quick_portfolio_desc")} />
          <QuickCard href="/news" icon="article" title={t("quick_news_title")} description={t("quick_news_desc")} />
          <QuickCard href="/compare" icon="compare_arrows" title={t("quick_compare_title")} description={t("quick_compare_desc")} />
          <QuickCard href="/asset/AAPL" icon="search" title={t("quick_search_title")} description={t("quick_search_desc")} />
          <QuickCard href="/risk" icon="warning" title={t("quick_risk_title")} description={t("quick_risk_desc")} />
          <QuickCard href="/lab" icon="biotech" title={t("quick_lab_title")} description={t("quick_lab_desc")} />
        </div>
      </section>

      {/* News */}
      {marketNews.length > 0 && (
        <section>
          <h2 className="font-headline-md text-headline-md text-ink-primary mb-4">{t("market_news")}</h2>
          <div className="space-y-2">
            {marketNews.map((item, i) => (
              <a
                key={i}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="card group flex items-start gap-4 p-4"
              >
                <span className="material-symbols-outlined text-accent-terra text-[20px] mt-0.5">article</span>
                <div className="min-w-0 flex-1">
                  <p className="font-body-md text-body-md text-ink-primary group-hover:text-accent-terra transition-colors">
                    {item.title}
                  </p>
                  <p className="label-caps mt-1" style={{ opacity: 0.6 }}>{item.publisher}</p>
                </div>
                <span className="material-symbols-outlined text-outline text-[16px]">arrow_forward</span>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function MetricCard({ label, value, legend, rawValue }: { label: string; value: string; legend: string; rawValue: number | null }) {
  const isNegative = rawValue != null && rawValue < 0;
  return (
    <div>
      <p className="label-caps flex items-center justify-between">
        {label}
      </p>
      <p className={`data-value mt-1.5 ${isNegative ? "text-red-600 dark:text-red-400" : ""}`}>
        {value}
      </p>
      <p className="text-[11px] text-on-surface-variant opacity-80 mt-1.5 leading-tight">
        {legend}
      </p>
    </div>
  )
}

function QuickCard({ href, icon, title, description }: {
  href: string; icon: string; title: string; description: string
}) {
  return (
    <Link href={href}>
      <div className="card group p-6 hover:ring-1 hover:ring-accent-terra/30 transition-all">
        <span className="material-symbols-outlined text-accent-terra text-[24px] mb-3">{icon}</span>
        <h3 className="font-headline-md text-ink-primary" style={{ fontSize: "16px" }}>{title}</h3>
        <p className="text-on-surface-variant font-body-md text-body-md mt-1">{description}</p>
      </div>
    </Link>
  )
}
