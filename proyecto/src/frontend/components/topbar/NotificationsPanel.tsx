"use client"

import { useEffect, useState, useRef, useCallback } from "react"
import { api, type AssetDetail } from "@/lib/api"
import ManageAlertsModal from "@/components/alerts/ManageAlertsModal"
import { useTranslations } from "next-intl"

interface Alert {
  id: string
  symbol: string
  alert_type: string
  threshold: number
  is_active: boolean
  triggered_at: string | null
  created_at: string
}

interface NewsItem {
  url: string
  ticker: string
  title: string
  publisher: string | null
  published_at: string | null
}

interface Movement {
  ticker: string
  name: string
  price: number | null
  change_pct: number
}

interface NotificationsPanelProps {
  isAuthenticated: boolean
  alerts: Alert[]
  onAlertsChange?: () => void
}

const LS_KEY = "notifications_read_ids"
const MOVEMENT_THRESHOLD = 0.02

function getReadIds(): string[] {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "[]")
  } catch {
    return []
  }
}

function saveReadIds(ids: string[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(ids))
}

function alertId(a: Alert) {
  return `alert-${a.id}-${a.triggered_at}`
}

function newsId(n: NewsItem) {
  return `news-${n.url}`
}

function moveId(m: Movement) {
  return `move-${m.ticker}-${new Date().toDateString()}`
}

export default function NotificationsPanel({ isAuthenticated, alerts, onAlertsChange }: NotificationsPanelProps) {
  const t = useTranslations("notifications")
  const [open, setOpen] = useState(false)
  const [manageOpen, setManageOpen] = useState(false)
  const [triggeredAlerts, setTriggeredAlerts] = useState<Alert[]>([])
  const [watchlistNews, setWatchlistNews] = useState<NewsItem[]>([])
  const [movements, setMovements] = useState<Movement[]>([])
  const [readIds, setReadIds] = useState<string[]>([])
  const [loaded, setLoaded] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setReadIds(getReadIds())
  }, [])

  useEffect(() => {
    const triggered = alerts.filter((a) => a.triggered_at != null).slice(0, 3)
    setTriggeredAlerts(triggered)
  }, [alerts])

  const loadData = useCallback(async () => {
    if (!isAuthenticated) {
      setLoaded(true)
      return
    }
    try {
      const [watchlistRes, newsRes] = await Promise.all([
        api.getWatchlist().catch(() => ({ items: [] })),
        api.recentNews(20).catch(() => ({ results: [] })),
      ])

      const watchlistTickers = watchlistRes.items.map((i) => i.ticker)

      if (watchlistTickers.length > 0) {
        const filtered = (newsRes.results as NewsItem[])
          .filter((n) => watchlistTickers.includes(n.ticker))
          .slice(0, 4)
        setWatchlistNews(filtered)

        const details = await Promise.all(
          watchlistTickers.map((t) =>
            api.assetDetail(t).catch(() => null),
          ),
        )
        const significantMoves = details
          .filter((d): d is AssetDetail => d != null)
          .filter((d) => Math.abs(d.change_pct ?? 0) >= MOVEMENT_THRESHOLD)
          .map((d) => ({
            ticker: d.ticker,
            name: d.name || d.ticker,
            price: d.price,
            change_pct: d.change_pct ?? 0,
          }))
          .slice(0, 3)
        setMovements(significantMoves)
      }
    } catch {
      // silent
    } finally {
      setLoaded(true)
    }
  }, [isAuthenticated])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [open])

  const allIds = [
    ...triggeredAlerts.map(alertId),
    ...watchlistNews.map(newsId),
    ...movements.map(moveId),
  ]

  const unreadCount = allIds.filter((id) => !readIds.includes(id)).length

  function handleOpen() {
    setOpen(!open)
    if (!open && unreadCount > 0) {
      const newReadIds = [...new Set([...readIds, ...allIds])]
      setReadIds(newReadIds)
      saveReadIds(newReadIds)
    }
  }

  const hasAlerts = triggeredAlerts.length > 0
  const hasNews = watchlistNews.length > 0
  const hasMovements = movements.length > 0
  const isEmpty = !hasAlerts && !hasNews && !hasMovements

  return (
    <div className="relative" ref={ref}>
      <button
        aria-label={t("title")}
        onClick={handleOpen}
        className="relative p-2 text-on-surface-variant hover:text-ink-primary transition-colors"
      >
        <span className="material-symbols-outlined text-[20px]">notifications</span>
        {unreadCount > 0 && (
          <span
            data-testid="notification-badge"
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold px-1"
          >
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 w-80 max-h-[28rem] overflow-y-auto bg-surface-container rounded-xl shadow-lg border border-divider z-50">
          <div className="p-3 border-b border-divider">
            <h3 className="font-headline-md text-ink-primary" style={{ fontSize: "14px" }}>
              {t("title")}
            </h3>
          </div>

          {!loaded ? (
            <div className="p-6 text-center">
              <span className="text-on-surface-variant text-sm">{t("loading")}</span>
            </div>
          ) : isEmpty ? (
            <div className="p-8 text-center">
              <span className="material-symbols-outlined text-on-surface-variant text-[32px] mb-2">
                check_circle
              </span>
              <p className="text-on-surface-variant text-sm">{t("empty")}</p>
            </div>
          ) : (
            <div className="divide-y divide-divider">
              {hasAlerts && (
                <div className="p-3">
                  <h4 className="label-caps mb-2 text-accent-terra">{t("section_alerts")}</h4>
                  <div className="space-y-2">
                    {triggeredAlerts.map((a) => (
                      <div key={a.id} className="flex items-start gap-2 text-sm">
                        {/* Misma convención de color que metric-up/metric-down: verde al superar, terracota al caer */}
                        <span
                          className={`material-symbols-outlined text-[16px] mt-0.5 ${
                            a.alert_type === "price_above" ? "text-positive" : "text-accent-terra"
                          }`}
                        >
                          {a.alert_type === "price_above" ? "trending_up" : "trending_down"}
                        </span>
                        <div className="min-w-0">
                          <p className="text-ink-primary font-medium">
                            {a.symbol}{" "}
                            <span className="text-on-surface-variant font-normal">
                              {a.alert_type === "price_above" ? t("alert_supero") : t("alert_cayo")} ${a.threshold}
                            </span>
                          </p>
                          <p className="text-on-surface-variant text-xs">
                            {a.triggered_at && new Date(a.triggered_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {hasNews && (
                <div className="p-3">
                  <h4 className="label-caps mb-2 text-accent-terra">{t("section_news")}</h4>
                  <div className="space-y-2">
                    {watchlistNews.map((n, i) => (
                      <a
                        key={i}
                        href={n.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-sm hover:bg-surface-container-high rounded-lg p-1.5 -mx-1.5 transition-colors"
                      >
                        <p className="text-ink-primary line-clamp-2">{n.title}</p>
                        <p className="text-on-surface-variant text-xs mt-0.5">
                          {n.publisher}
                        </p>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {hasMovements && (
                <div className="p-3">
                  <h4 className="label-caps mb-2 text-accent-terra">{t("section_movements")}</h4>
                  <div className="space-y-2">
                    {movements.map((m) => {
                      const pct = m.change_pct * 100
                      const positive = pct >= 0
                      return (
                        <div key={m.ticker} className="flex items-center justify-between text-sm">
                          <div>
                            <span className="text-ink-primary font-medium">{m.ticker}</span>
                            <span className="text-on-surface-variant ml-1.5">
                              {m.price != null ? `$${m.price.toFixed(2)}` : "—"}
                            </span>
                          </div>
                          <span className={positive ? "metric-up" : "metric-down"}>
                            {positive ? "+" : ""}{pct.toFixed(2)}%
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {isAuthenticated && (
            <div className="sticky bottom-0 bg-surface-container border-t border-divider p-2">
              <button
                onClick={() => { setOpen(false); setManageOpen(true) }}
                className="w-full text-center label-caps text-accent-terra hover:text-ink-primary transition-colors py-1"
              >
                {t("manage_alerts")}
              </button>
            </div>
          )}
        </div>
      )}

      <ManageAlertsModal
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        onChanged={onAlertsChange}
      />
    </div>
  )
}
