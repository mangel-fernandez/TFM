"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { api, type AssetDetail } from "@/lib/api"
import { CardSkeleton } from "@/components/Skeleton"
import { useTranslations } from "next-intl"
import { useCurrency } from "@/components/providers/CurrencyProvider"

interface WatchlistSectionProps {
  isAuthenticated: boolean
}

interface WatchlistAsset extends AssetDetail {
  added_at?: string
}

export default function WatchlistSection({ isAuthenticated }: WatchlistSectionProps) {
  const t = useTranslations("dashboard_home")
  const { formatCurrency } = useCurrency()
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
      <div className="flex items-end justify-between mb-6 pb-4 border-b border-divider">
        <h2 className="font-headline-md text-headline-md text-ink-primary flex items-center gap-2">
          <span className="material-symbols-outlined text-[24px]">visibility</span>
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
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {assets.map((asset) => {
            const pct = asset.change_pct ?? 0;
            const isUp = pct >= 0;
            return (
              <div
                key={asset.ticker}
                className="card group relative overflow-hidden p-6 flex flex-col gap-4 hover:-translate-y-1 hover:border-on-surface-variant hover:shadow-md transition-all duration-300"
              >
                <div className="absolute top-4 right-4 z-20 flex items-center justify-center w-8 h-8">
                  {/* Estrella Dorada visible por defecto, se desvanece en hover */}
                  <span className="material-symbols-outlined text-[20px] text-status-gold absolute transition-all duration-300 opacity-100 group-hover:opacity-0 group-hover:scale-50 pointer-events-none">
                    star
                  </span>

                  {/* Botón de Borrar (X) oculto por defecto, aparece rotando en hover */}
                  <button
                    aria-label={`quitar ${asset.ticker}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRemove(asset.ticker);
                    }}
                    className="w-full h-full flex items-center justify-center rounded-full text-on-surface-variant opacity-0 scale-50 group-hover:opacity-100 group-hover:scale-100 hover:text-accent-terra hover:bg-surface-container-high transition-all duration-300"
                  >
                    <span className="material-symbols-outlined text-[20px]">close</span>
                  </button>
                </div>
                <Link href={`/asset/${asset.ticker}`} className="flex flex-col gap-2 z-10 w-full h-full">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-surface-container-high border border-outline-variant/30 flex items-center justify-center flex-shrink-0">
                      <span className="font-headline-md text-ink-primary font-bold text-xl">
                        {asset.ticker.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-headline-md text-[20px] font-bold text-ink-primary tracking-tight leading-tight">
                        {asset.ticker}
                      </span>
                      <span className="text-[14px] text-on-surface-variant truncate max-w-[150px]">
                        {asset.name || "Asset"}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-row items-end justify-between w-full">
                    <div className="flex flex-col">
                      <span className="font-headline-md text-[28px] md:text-[32px] font-medium text-ink-primary tracking-tight leading-none">
                        {asset.price != null
                          ? formatCurrency(asset.price, 2)
                          : "—"}
                      </span>
                    </div>
                    {asset.change_pct != null && (
                      <div className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border text-[14px] font-semibold ${isUp ? 'text-positive bg-positive-subtle border-positive/10' : 'text-accent-terra bg-negative-subtle border-accent-terra/10'}`}>
                        <span className="material-symbols-outlined text-[18px]">
                          {isUp ? "arrow_upward" : "arrow_downward"}
                        </span>
                        <span>
                          {isUp ? "+" : ""}
                          {(pct * 100).toFixed(2)}%
                        </span>
                      </div>
                    )}
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </section>
  )
}
