"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { api, type AssetDetail, type AssetNews, type PortfolioResponse } from "@/lib/api"
import { PriceDisplay } from "@/components/PriceDisplay"
import { RiskBadge } from "@/components/RiskBadge"
import { MifidBadge, DataBadge } from "@/components/DataBadge"
import { CardSkeleton } from "@/components/Skeleton"

// Finnhub free tier no incluye índices nativos (^GSPC/^IXIC/^DJI devuelven
// "Market data subscription required for CFD indices"). Usamos ETFs que los
// replican y sí están disponibles en el plan gratuito.
const MARKET_INDICES = ["SPY", "QQQ", "DIA"]
const INDEX_LABELS: Record<string, string> = {
  SPY: "S&P 500",
  QQQ: "NASDAQ",
  DIA: "Dow Jones",
}

export default function Home() {
  const [indices, setIndices] = useState<AssetDetail[]>([])
  const [loading, setLoading] = useState(true)
  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null)
  const [marketNews, setMarketNews] = useState<AssetNews[]>([])

  useEffect(() => {
    async function load() {
      try {
        const data = await api.batchAssets(MARKET_INDICES)
        setIndices(data)
        const sp500 = data.find((a) => a.ticker === "SPY")
        if (sp500?.news) setMarketNews(sp500.news.slice(0, 5))
      } catch {
        setIndices([])
      } finally {
        setLoading(false)
      }
    }
    load()

    const stored = sessionStorage.getItem("portfolio_analysis")
    if (stored) {
      try { setPortfolio(JSON.parse(stored)) } catch { /* ignore */ }
    }
  }, [])

  return (
    <div className="animate-fade-in space-y-8">
      <header>
        <MifidBadge />
        <h1 className="font-display-lg text-display-lg text-ink-primary">Dashboard</h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant mt-2">
          Resumen de mercado y cartera
        </p>
      </header>

      {/* Market indices */}
      <section>
        <h2 className="font-headline-md text-headline-md text-ink-primary mb-4">Mercado</h2>
        {loading ? (
          <div className="grid gap-6 md:grid-cols-3">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {indices.map((idx) => {
              const changePct = idx.change_pct != null ? idx.change_pct * 100 : 0
              return (
                <Link key={idx.ticker} href={`/asset/${idx.ticker}`}>
                  <div className="card group">
                    <div className="card-header">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="label-caps">{INDEX_LABELS[idx.ticker] || idx.ticker}</p>
                          <p className="data-value text-2xl mt-1">
                            {idx.price != null ? `$${idx.price.toFixed(2)}` : "—"}
                          </p>
                        </div>
                        <PriceDisplay value={changePct} size="lg" />
                      </div>
                    </div>
                    <div className="p-4">
                      <DataBadge source="Finnhub" delay="20 min delay" currency="USD" />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-br to-surface-container-high opacity-0 group-hover:opacity-100 duration-300 pointer-events-none" />
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* Portfolio summary */}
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
