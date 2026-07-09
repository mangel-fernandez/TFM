"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { api, type AssetDetail } from "@/lib/api"
import { CardSkeleton } from "@/components/Skeleton"
import { useTranslations } from "next-intl"

interface WatchlistSectionProps {
  isAuthenticated: boolean
}

interface WatchlistAsset extends AssetDetail {
  added_at?: string
}

export default function WatchlistSection({ isAuthenticated }: WatchlistSectionProps) {
  export default function WatchlistSection({ isAuthenticated }: WatchlistSectionProps) {
    const t = useTranslations("dashboard_home")
    const [assets, setAssets] = useState<WatchlistAsset[]>([])
    const [loading, setLoading] = useState(true)
    const [showSearch, setShowSearch] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")
    const [searchResults, setSearchResults] = useState<{ ticker: string; name: string }[]>([])
    const [searching, setSearching] = useState(false)

    const loadWatchlist = useCallback(async () => {
      try {
        const { items } = await api.getWatchlist()
        if (items.length === 0) {
          setAssets([])
          return
        }
        const details = await Promise.all(
          items.map(async (item) => {
            try {
              const detail = await api.assetDetail(item.ticker)
              return { ...detail, added_at: item.added_at } as WatchlistAsset
            } catch {
              return null
            }
          }),
        )
        setAssets(details.filter((d): d is WatchlistAsset => d !== null))
      } catch {
        setAssets([])
      } finally {
        setLoading(false)
      }
    }, [])

    useEffect(() => {
      if (!isAuthenticated) return
      loadWatchlist()
    }, [isAuthenticated, loadWatchlist])

    useEffect(() => {
      if (!searchQuery || searchQuery.length < 1) {
        setSearchResults([])
        return
      }
      const timeout = setTimeout(async () => {
        setSearching(true)
        try {
          const res = await api.searchAssets(searchQuery)
          setSearchResults(
            res.results
              .filter((r) => !assets.some((a) => a.ticker === r.ticker))
              .slice(0, 5),
          )
        } catch {
          setSearchResults([])
        } finally {
          setSearching(false)
        }
      }, 300)
      return () => clearTimeout(timeout)
    }, [searchQuery, assets])

    const handleRemove = async (ticker: string) => {
      await api.removeFromWatchlist(ticker)
      setAssets((prev) => prev.filter((a) => a.ticker !== ticker))
    }

    const handleAdd = async (ticker: string) => {
      await api.addToWatchlist(ticker)
      setShowSearch(false)
      setSearchQuery("")
      setSearchResults([])
      try {
        const detail = await api.assetDetail(ticker)
        setAssets((prev) => [...prev, detail as WatchlistAsset])
      } catch {
        await loadWatchlist()
      }
    }

    if (!isAuthenticated) return null

    return (
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-headline-md text-headline-md text-ink-primary">
            {t("watchlist_title")}
          </h2>
          {assets.length > 0 && assets.length < 3 && (
            <button
              aria-label="añadir favorito"
              onClick={() => setShowSearch(!showSearch)}
              className="flex items-center gap-1 label-caps text-accent-terra hover:text-ink-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">add_circle</span>
            </button>
          )}
        </div>

        {showSearch && (
          <div className="mb-4 relative">
            <input
              type="text"
              placeholder="Buscar activo..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-divider bg-surface text-ink-primary font-body-md focus:outline-none focus:ring-2 focus:ring-accent-terra/30"
              autoFocus
            />
            {searchResults.length > 0 && (
              <div className="absolute z-20 mt-1 w-full bg-surface-container rounded-lg shadow-lg border border-divider overflow-hidden">
                {searchResults.map((r) => (
                  <button
                    key={r.ticker}
                    onClick={() => handleAdd(r.ticker)}
                    className="w-full px-4 py-3 text-left hover:bg-surface-container-high transition-colors flex justify-between items-center"
                  >
                    <span className="font-body-md text-ink-primary">{r.name}</span>
                    <span className="label-caps text-on-surface-variant">{r.ticker}</span>
                  </button>
                ))}
              </div>
            )}
            {searching && (
              <div className="absolute z-20 mt-1 w-full bg-surface-container rounded-lg shadow-lg border border-divider p-4 text-center">
                <span className="text-on-surface-variant font-body-md">Buscando...</span>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 md:grid-cols-3">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : assets.length === 0 ? (
          <div className="card p-8 text-center">
            <span className="material-symbols-outlined text-accent-terra text-[32px] mb-2">
              star_border
            </span>
            <p className="font-body-md text-on-surface-variant">
              {t("watchlist_add")}
            </p>
            <button
              aria-label="añadir favorito"
              onClick={() => setShowSearch(true)}
              className="mt-3 inline-flex items-center gap-1 label-caps text-accent-terra hover:text-ink-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              Añadir
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {assets.map((asset) => (
              <div key={asset.ticker} className="card group relative overflow-hidden p-4">
                <button
                  aria-label={`quitar ${asset.ticker}`}
                  onClick={() => handleRemove(asset.ticker)}
                  className="absolute top-2 right-2 z-10 w-6 h-6 flex items-center justify-center rounded-full text-on-surface-variant hover:text-ink-primary hover:bg-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
                <Link href={`/asset/${asset.ticker}`}>
                  <div>
                    <h3 className="font-headline-md text-ink-primary" style={{ fontSize: "16px" }}>
                      {asset.name || asset.ticker}
                    </h3>
                    <p className="label-caps mt-0.5">({asset.ticker})</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="data-value-sm">
                      {asset.price != null
                        ? `$${asset.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : "—"}
                    </span>
                    {asset.change_pct != null && (
                      <span className={(asset.change_pct ?? 0) >= 0 ? "metric-up" : "metric-down"}>
                        <span className="material-symbols-outlined text-[14px]">
                          {(asset.change_pct ?? 0) >= 0 ? "trending_up" : "trending_down"}
                        </span>
                        {(asset.change_pct ?? 0) >= 0 ? "+" : ""}
                        {((asset.change_pct ?? 0) * 100).toFixed(2)}%
                      </span>
                    )}
                  </div>
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    )
  }
