"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { api, type AssetNews, type PortfolioResponse } from "@/lib/api"
import { RiskBadge } from "@/components/RiskBadge"
import { MifidBadge } from "@/components/DataBadge"
import MarketMonitor from "@/components/dashboard/MarketMonitor"
import WatchlistSection from "@/components/dashboard/WatchlistSection"
import PortfolioCards from "@/components/dashboard/PortfolioCards"
import { useAuth } from "@/lib/auth"

export default function Home() {
  const { user } = useAuth()
  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null)
  const [marketNews, setMarketNews] = useState<AssetNews[]>([])

  useEffect(() => {
    api.marketOverview()
      .then((data) => {
        const spy = data.indices.find((i) => i.ticker === "SPY")
        if (spy) {
          api.assetDetail("SPY")
            .then((d) => { if (d?.news) setMarketNews(d.news.slice(0, 5)) })
            .catch(() => {})
        }
      })
      .catch(() => {})

    const stored = sessionStorage.getItem("portfolio_analysis")
    if (stored) {
      try { setPortfolio(JSON.parse(stored)) } catch { /* ignore */ }
    }
  }, [])

  useEffect(() => {
    if (!user || portfolio) return
    const stored = sessionStorage.getItem("portfolio_analysis")
    if (stored) return

    api.listPortfolios()
      .then((portfolios) => {
        const defaultP = portfolios.find((p) => p.is_default) || portfolios[0]
        if (!defaultP || defaultP.asset_count === 0) return
        return api.getPortfolioAssets(defaultP.id).then((assets) => {
          const holdings = assets.map((a) => ({
            ticker: a.symbol,
            weight: a.quantity,
          }))
          const totalWeight = holdings.reduce((s, h) => s + h.weight, 0)
          const normalized = holdings.map((h) => ({
            ticker: h.ticker,
            weight: totalWeight > 0 ? h.weight / totalWeight : 0,
          }))
          return api.analyzePortfolio(normalized)
        })
      })
      .then((result) => {
        if (result) {
          setPortfolio(result)
          sessionStorage.setItem("portfolio_analysis", JSON.stringify(result))
        }
      })
      .catch(() => {})
  }, [user, portfolio])

  return (
    <div className="animate-fade-in space-y-8">
      <header className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h1 className="font-headline-md text-headline-md text-ink-primary">Dashboard</h1>
          <span className="text-on-surface-variant font-body-md text-body-md">— Resumen de mercado y cartera</span>
        </div>
        <MifidBadge />
      </header>

      <MarketMonitor />

      <WatchlistSection isAuthenticated={!!user} />

      {/* Portfolio cards (F-022 R-008) */}
      <PortfolioCards />

      {/* Portfolio summary (simulation) */}
      {portfolio && (
        <section>
          <h2 className="font-headline-md text-headline-md text-ink-primary mb-4">
            Resumen de cartera
          </h2>
          <div className="card">
            <div className="card-header flex items-center justify-between">
              <span className="font-headline-md text-headline-md text-ink-primary">Métricas</span>
              {portfolio.hhi != null && (
                <RiskBadge level={portfolio.hhi < 0.15 ? "ok" : portfolio.hhi < 0.25 ? "warn" : "high"} />
              )}
            </div>
            <div className="p-6 grid grid-cols-2 gap-6 md:grid-cols-4">
              <MetricCard label="Sharpe Ratio" value={portfolio.sharpe_ratio?.toFixed(2) ?? "—"} />
              <MetricCard
                label="Volatilidad"
                value={portfolio.annualized_volatility != null ? `${(portfolio.annualized_volatility * 100).toFixed(1)}%` : "—"}
              />
              <MetricCard
                label="Máx. Drawdown"
                value={portfolio.max_drawdown != null ? `${(portfolio.max_drawdown * 100).toFixed(1)}%` : "—"}
              />
              <MetricCard label="HHI" value={portfolio.hhi?.toFixed(2) ?? "—"} />
            </div>
          </div>
        </section>
      )}

      {/* Quick access */}
      <section>
        <h2 className="font-headline-md text-headline-md text-ink-primary mb-4">Acceso rápido</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <QuickCard href="/portfolio" icon="pie_chart" title="Mi cartera" description="Analiza riesgos y métricas" />
          <QuickCard href="/news" icon="article" title="Noticias" description="Búsqueda semántica de noticias" />
          <QuickCard href="/compare" icon="compare_arrows" title="Comparador" description="Compara activos lado a lado" />
          <QuickCard href="/asset/AAPL" icon="search" title="Buscar activos" description="Acciones, ETFs y criptos" />
          <QuickCard href="/risk" icon="warning" title="Riesgos" description="Concentración y correlación" />
          <QuickCard href="/chat" icon="auto_awesome" title="Asistente IA" description="Consulta con IA financiera" />
        </div>
      </section>

      {/* News */}
      {marketNews.length > 0 && (
        <section>
          <h2 className="font-headline-md text-headline-md text-ink-primary mb-4">Noticias de mercado</h2>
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

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="label-caps">{label}</p>
      <p className="data-value mt-1.5">{value}</p>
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
