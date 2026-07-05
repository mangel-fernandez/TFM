"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { api, type MarketIndex } from "@/lib/api"
import { CardSkeleton } from "@/components/Skeleton"

const TABS = [
  { key: "popular", label: "Índices populares" },
  { key: "top", label: "Mejores del día" },
  { key: "under", label: "Peores del día" },
] as const

type TabKey = (typeof TABS)[number]["key"]

const POPULAR_ORDER = ["SPY", "QQQ", "DIA"]

function getTabItems(indices: MarketIndex[], tab: TabKey): MarketIndex[] {
  if (tab === "popular") {
    return POPULAR_ORDER
      .map((t) => indices.find((i) => i.ticker === t))
      .filter((i): i is MarketIndex => i != null)
      .slice(0, 3)
  }
  const sorted = [...indices].sort((a, b) => {
    const aV = a.change_pct ?? 0
    const bV = b.change_pct ?? 0
    return tab === "top" ? bV - aV : aV - bV
  })
  return sorted.slice(0, 3)
}

function MonitorSparkline({ closes, positive }: { closes: number[]; positive: boolean }) {
  if (!Array.isArray(closes) || closes.length < 2) return null
  const min = Math.min(...closes)
  const max = Math.max(...closes)
  const range = max - min || 1
  const points = closes
    .map((c, i) => {
      const x = (i / (closes.length - 1)) * 100
      const y = 28 - ((c - min) / range) * 24
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")

  const fillPoints = `0,30 ${points} 100,30`
  const color = positive ? "#2e7d32" : "rgb(217,119,87)"
  const fillColor = positive ? "rgba(46,125,50,0.1)" : "rgba(217,119,87,0.1)"

  return (
    <svg
      viewBox="0 0 100 30"
      className="absolute bottom-0 left-0 w-full h-1/2 opacity-80"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polygon points={fillPoints} fill={fillColor} />
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function IndexCard({ item }: { item: MarketIndex }) {
  const changePct = (item.change_pct ?? 0) * 100
  const positive = changePct >= 0

  return (
    <Link href={`/asset/${item.ticker}`}>
      <div className="card group relative overflow-hidden h-32 p-4 flex flex-col">
        <div className="flex justify-between items-start z-10 relative">
          <div>
            <h3 className="font-headline-md text-ink-primary" style={{ fontSize: "16px" }}>
              {item.label}
            </h3>
            <p className="label-caps mt-0.5">({item.ticker})</p>
          </div>
        </div>
        <div className="mt-auto z-10 relative flex items-center justify-between">
          <span className="data-value-sm">
            {item.price != null ? `$${item.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—"}
          </span>
          <span className={positive ? "metric-up" : "metric-down"}>
            <span className="material-symbols-outlined text-[14px]">
              {positive ? "trending_up" : "trending_down"}
            </span>
            {positive ? "+" : ""}{changePct.toFixed(2)}%
          </span>
        </div>
        <MonitorSparkline closes={item.closes} positive={positive} />
      </div>
    </Link>
  )
}

export default function MarketMonitor() {
  const [indices, setIndices] = useState<MarketIndex[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabKey>("popular")

  useEffect(() => {
    api.marketOverview()
      .then((data) => setIndices(data.indices))
      .catch(() => setIndices([]))
      .finally(() => setLoading(false))
  }, [])

  const items = getTabItems(indices, activeTab)

  return (
    <section>
      <div className="mb-4 border-b border-divider pb-2">
        <h2 className="font-headline-md text-headline-md text-ink-primary mb-4">
          Hoy en los mercados
        </h2>
        <div className="flex gap-6">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`label-caps pb-2 border-b-2 transition-colors ${
                activeTab === tab.key
                  ? "text-ink-primary border-accent-terra font-bold"
                  : "text-on-surface-variant border-transparent hover:text-ink-primary"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : items.length === 0 ? (
        <p className="text-on-surface-variant font-body-md">Sin datos de mercado disponibles</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {items.map((item) => (
            <IndexCard key={item.ticker} item={item} />
          ))}
        </div>
      )}
    </section>
  )
}
