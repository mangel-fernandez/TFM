"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { api, type MarketIndex } from "@/lib/api"
import { CardSkeleton } from "@/components/Skeleton"
import { useTranslations } from "next-intl"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"
import { useCurrency } from "@/components/providers/CurrencyProvider"

const TABS = [
  { key: "popular", label: "tab_popular" },
  { key: "top", label: "tab_top" },
  { key: "under", label: "tab_under" },
  { key: "crypto", label: "tab_crypto" },
] as const

type TabKey = (typeof TABS)[number]["key"]

const POPULAR_ORDER = ["SPY", "QQQ", "DIA"]
const REFRESH_INTERVAL = 60_000
const TICK_INTERVAL = 2_500

function getTabItems(indices: MarketIndex[], crypto: MarketIndex[], tab: TabKey): MarketIndex[] {
  if (tab === "crypto") return crypto.slice(0, 3)
  if (tab === "popular") {
    return POPULAR_ORDER
      .map((t) => indices.find((i) => i.ticker === t))
      .filter((i): i is MarketIndex => i != null)
      .slice(0, 3)
  }
  const all = [...indices, ...crypto]
  const sorted = [...all].sort((a, b) => {
    const aV = a.change_pct ?? 0
    const bV = b.change_pct ?? 0
    return tab === "top" ? bV - aV : aV - bV
  })
  return sorted.slice(0, 3)
}

// ── Micro-ticking: small random price variations between real refreshes ──
function microTick(items: MarketIndex[]): MarketIndex[] {
  return items.map((item) => {
    if (item.price == null) return item
    const noise = (Math.random() - 0.5) * 0.001 * item.price
    return { ...item, price: item.price + noise }
  })
}

// ── Ticker Tape ──────────────────────────────────────────────────────────
function TickerTape({ indices, crypto }: { indices: MarketIndex[]; crypto: MarketIndex[] }) {
  const { formatCurrency } = useCurrency()
  const numberLocale = useNumberLocale()
  const all = [...indices, ...crypto]
  if (all.length === 0) return null

  const renderItem = (item: MarketIndex, i: number) => {
    const pct = (item.change_pct ?? 0) * 100
    const positive = pct >= 0
    return (
      <span key={`${item.ticker}-${i}`} className="inline-flex items-center gap-2 whitespace-nowrap px-4">
        <span className="font-data-sm text-data-sm text-ink-primary font-semibold">{item.ticker}</span>
        <span className="font-data-sm text-data-sm text-on-surface-variant">
          {item.price != null ? formatCurrency(item.price, 2) : "—"}
        </span>
        <span className={`font-data-sm text-data-sm font-semibold ${positive ? "text-positive" : "text-accent-terra"}`}>
          {positive ? "▲" : "▼"} {formatNumber(Math.abs(pct), numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
        </span>
        <span className="text-divider mx-2">│</span>
      </span>
    )
  }

  return (
    <div className="relative overflow-hidden rounded bg-surface-container-high/50 py-1.5 mb-4 w-full">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-surface-container-high/80 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-surface-container-high/80 to-transparent" />
      <div className="animate-ticker-scroll flex w-max">
        {all.map((item, i) => renderItem(item, i))}
        {all.map((item, i) => renderItem(item, i + all.length))}
      </div>
    </div>
  )
}

// ── Countdown Ring ───────────────────────────────────────────────────────
function CountdownRing({ refreshKey }: { refreshKey: number }) {
  const R = 14
  const C = 2 * Math.PI * R

  return (
    <svg width="16" height="16" viewBox="0 0 32 32" className="shrink-0">
      <circle cx="16" cy="16" r={R} fill="none" stroke="currentColor" strokeWidth="2" opacity="0.15" />
      <circle
        key={refreshKey}
        cx="16" cy="16" r={R}
        fill="none"
        stroke="#2e7d32"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={C}
        strokeDashoffset="0"
        transform="rotate(-90 16 16)"
        style={{ animation: `countdown ${REFRESH_INTERVAL}ms linear forwards` }}
      />
    </svg>
  )
}

// ── Animated Sparkline ───────────────────────────────────────────────────
function MonitorSparkline({ closes, positive, animKey }: { closes: number[]; positive: boolean; animKey: number }) {
  const pathRef = useRef<SVGPolylineElement>(null)

  useEffect(() => {
    const el = pathRef.current
    if (!el || typeof el.getTotalLength !== "function") return
    const len = el.getTotalLength()
    el.style.strokeDasharray = `${len}`
    el.style.strokeDashoffset = `${len}`
    el.getBoundingClientRect()
    el.style.transition = "stroke-dashoffset 1.2s ease-out"
    el.style.strokeDashoffset = "0"
  }, [animKey])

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
  const fillColor = positive ? "rgba(46,125,50,0.08)" : "rgba(217,119,87,0.08)"

  return (
    <svg
      viewBox="0 0 100 30"
      className="absolute bottom-0 left-0 w-full h-1/2 opacity-80"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polygon points={fillPoints} fill={fillColor} />
      <polyline
        ref={pathRef}
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
      {/* Scanning line */}
      <line
        x1="0" y1="0" x2="0" y2="30"
        stroke={color}
        strokeWidth="0.8"
        opacity="0.3"
        vectorEffect="non-scaling-stroke"
        className="animate-scan-line"
      />
    </svg>
  )
}

// ── Index Card with chromatic flash ──────────────────────────────────────
function IndexCard({ item, flashColor, animKey }: { item: MarketIndex; flashColor: string | null; animKey: number }) {
  const { formatCurrency } = useCurrency()
  const numberLocale = useNumberLocale()
  const changePct = (item.change_pct ?? 0) * 100
  const positive = changePct >= 0

  const flashRing = flashColor === "green"
    ? "ring-1 ring-positive/30 bg-positive/[0.03]"
    : flashColor === "red"
      ? "ring-1 ring-accent-terra/30 bg-accent-terra/[0.03]"
      : ""

  return (
    <Link href={`/asset/${item.ticker}`}>
      <div className={`card group relative overflow-hidden h-32 p-4 flex flex-col transition-all duration-500 ${flashRing}`}>
        <div className="flex justify-between items-start z-10 relative">
          <div>
            <h3 className="font-headline-md text-ink-primary" style={{ fontSize: "16px" }}>
              {item.label}
            </h3>
            <p className="label-caps mt-0.5">({item.ticker})</p>
          </div>
        </div>
        <div className="mt-auto z-10 relative flex items-center justify-between">
          <span className={`font-data-sm text-data-sm font-semibold tabular-nums transition-all duration-300 ${flashColor ? "scale-105" : ""}`}>
            {item.price != null ? formatCurrency(item.price, 2) : "—"}
          </span>
          <span className={`${positive ? "metric-up" : "metric-down"} tabular-nums transition-all duration-300 ${flashColor ? "scale-105" : ""}`}>
            <span className="material-symbols-outlined text-[14px]">
              {positive ? "trending_up" : "trending_down"}
            </span>
            {positive ? "+" : ""}{formatNumber(changePct, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
          </span>
        </div>
        <MonitorSparkline closes={item.closes} positive={positive} animKey={animKey} />
      </div>
    </Link>
  )
}

function timeAgo(ts: number): string {
  const secs = Math.floor((Date.now() - ts) / 1000)
  if (secs < 5) return "ahora"
  if (secs < 60) return `hace ${secs}s`
  return `hace ${Math.floor(secs / 60)}min`
}

// ── Main Component ───────────────────────────────────────────────────────
export default function MarketMonitor() {
  const t = useTranslations("dashboard_home")
  const [indices, setIndices] = useState<MarketIndex[]>([])
  const [crypto, setCrypto] = useState<MarketIndex[]>([])
  const [displayIndices, setDisplayIndices] = useState<MarketIndex[]>([])
  const [displayCrypto, setDisplayCrypto] = useState<MarketIndex[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabKey>("popular")
  const [lastUpdate, setLastUpdate] = useState(0)
  const [agoText, setAgoText] = useState("")
  const [flashColor, setFlashColor] = useState<string | null>(null)
  const [animKey, setAnimKey] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchData = useCallback(() => {
    api.marketOverview()
      .then((data) => {
        setIndices(data.indices)
        setCrypto(data.crypto ?? [])
        setDisplayIndices(data.indices)
        setDisplayCrypto(data.crypto ?? [])
        setLastUpdate(Date.now())
        setAnimKey((k) => k + 1)

        const spyPrev = indices.find((i) => i.ticker === "SPY")
        const spyNew = data.indices.find((i) => i.ticker === "SPY")
        if (spyPrev && spyNew && spyPrev.price && spyNew.price) {
          setFlashColor(spyNew.price >= spyPrev.price ? "green" : "red")
        } else {
          setFlashColor("green")
        }
        setTimeout(() => setFlashColor(null), 900)
      })
      .catch(() => { })
      .finally(() => setLoading(false))
  }, [indices])

  // Real data refresh
  useEffect(() => {
    fetchData()
    intervalRef.current = setInterval(fetchData, REFRESH_INTERVAL)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Micro-ticking between real refreshes
  useEffect(() => {
    if (indices.length === 0) return
    tickRef.current = setInterval(() => {
      setDisplayIndices((prev) => microTick(prev))
      setDisplayCrypto((prev) => microTick(prev))
    }, TICK_INTERVAL)
    return () => { if (tickRef.current) clearInterval(tickRef.current) }
  }, [indices, crypto])

  // Ago text updater
  useEffect(() => {
    if (!lastUpdate) return
    setAgoText(timeAgo(lastUpdate))
    const id = setInterval(() => setAgoText(timeAgo(lastUpdate)), 1000)
    return () => clearInterval(id)
  }, [lastUpdate])

  const items = getTabItems(displayIndices, displayCrypto, activeTab)

  return (
    <section className="overflow-hidden">
      {/* Ticker Tape */}
      {!loading && <TickerTape indices={displayIndices} crypto={displayCrypto} />}

      <div className="mb-4 border-b border-divider pb-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-headline-md text-headline-md text-ink-primary">
            {t("market_monitor_title")}
          </h2>
          {lastUpdate > 0 && (
            <span className="inline-flex items-center gap-2 text-[11px] text-on-surface-variant/60">
              <CountdownRing refreshKey={animKey} />
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                LIVE
              </span>
              <span className="tabular-nums">{agoText}</span>
            </span>
          )}
        </div>
        <div className="flex gap-6">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`label-caps pb-2 border-b-2 transition-colors ${activeTab === tab.key
                ? "text-ink-primary border-accent-terra font-bold"
                : "text-on-surface-variant border-transparent hover:text-ink-primary"
                }`}
            >
              {t(tab.label)}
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
        <p className="text-on-surface-variant font-body-md">{t("market_monitor_no_data")}</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {items.map((item) => (
            <IndexCard key={item.ticker} item={item} flashColor={flashColor} animKey={animKey} />
          ))}
        </div>
      )}
    </section>
  )
}
