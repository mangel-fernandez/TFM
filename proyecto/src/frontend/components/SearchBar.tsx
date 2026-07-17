"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import Link from "next/link"
import { api, type AssetResult } from "@/lib/api"
import { useTranslations } from "next-intl"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"
import { useCurrency } from "@/components/providers/CurrencyProvider"

export interface SearchBarProps {
  onSelectAsset?: (ticker: string, name?: string, asset?: AssetResult) => void
}

export default function SearchBar({ onSelectAsset }: SearchBarProps) {
  const t = useTranslations("search")
  const numberLocale = useNumberLocale()
  const { formatCurrency } = useCurrency()
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<AssetResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searched, setSearched] = useState(false)

  const handleSearch = useCallback(async () => {
    const q = query.trim()
    if (q.length < 2) return
    setLoading(true)
    setError(null)
    setSearched(true)
    try {
      const data = await api.searchAssets(q)
      setResults(data.results)
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error"))
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [query, t])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch()
  }

  return (
    <div className="w-full">
      <div className="relative flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t("placeholder")}
          className="input pl-10"
          minLength={2}
        />
        <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">search</span>
        <button
          onClick={handleSearch}
          disabled={loading || query.trim().length < 2}
          className="btn-primary"
        >
          {loading ? t("searching") : t("button")}
        </button>
      </div>

      {query.trim().length > 0 && query.trim().length < 2 && (
        <p className="mt-1.5 text-xs text-on-surface-variant">Escribe el nombre de la empresa, cripto o ticker</p>
      )}

      {error && (
        <div className="mt-3 rounded border border-error/40 bg-negative-subtle px-4 py-3 font-body-md text-body-md text-error">
          {error}
        </div>
      )}

      {searched && !loading && !error && results.length === 0 && (
        <div className="mt-3 card px-4 py-8 text-center font-body-md text-body-md text-on-surface-variant">
          No se encontraron resultados para &ldquo;{query}&rdquo;
        </div>
      )}

      {results.length > 0 && (
        <div className="mt-3 overflow-hidden card">
          <div className="grid grid-cols-6 gap-2 bg-paper-base border-b border-divider px-4 py-2.5 label-caps">
            <span>Ticker</span>
            <span className="col-span-2">Nombre</span>
            <span>Tipo</span>
            <span>Precio</span>
            <span>Var.</span>
          </div>
          {results.map((asset) => {
            const inner = (
              <>
                <span className="font-medium text-accent-terra">{asset.ticker}</span>
                <span className="col-span-2 truncate text-on-surface">{asset.name}</span>
                <span className="capitalize text-on-surface-variant">{asset.type}</span>
                <span className="data-value-sm">
                  {asset.price != null ? formatCurrency(asset.price, 2) : "—"}
                </span>
                <span className={asset.change_pct != null ? (asset.change_pct >= 0 ? "metric-up" : "metric-down") : ""}>
                  {asset.change_pct != null ? `${asset.change_pct >= 0 ? "+" : ""}${formatNumber(asset.change_pct, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%` : "—"}
                </span>
              </>
            )
            const className = "grid grid-cols-6 gap-2 border-b border-divider px-4 py-2.5 text-sm last:border-0 transition-colors hover:bg-surface-container w-full text-left"

            if (onSelectAsset) {
              return (
                <button
                  key={asset.ticker}
                  className={className}
                  onClick={() => {
                    onSelectAsset(asset.ticker, asset.name, asset)
                    setQuery("")
                    setResults([])
                    setSearched(false)
                  }}
                >
                  {inner}
                </button>
              )
            }

            return (
              <Link key={asset.ticker} href={`/asset/${asset.ticker}`} className={className}>
                {inner}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
