"use client"

import { useState, useCallback } from "react"
import Link from "next/link"
import { api, type AssetResult } from "@/lib/api"

export default function SearchBar() {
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
      setError(e instanceof Error ? e.message : "Error al buscar")
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [query])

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
          placeholder="Buscar por ticker o nombre (ej: AAPL, Bitcoin)..."
          className="input pl-10"
          minLength={2}
        />
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">🔍</span>
        <button
          onClick={handleSearch}
          disabled={loading || query.trim().length < 2}
          className="btn-primary"
        >
          {loading ? "Buscando..." : "Buscar"}
        </button>
      </div>

      {query.trim().length > 0 && query.trim().length < 2 && (
        <p className="mt-1.5 text-xs text-gray-500">Introduce al menos 2 caracteres para buscar</p>
      )}

      {error && (
        <div className="mt-3 rounded-lg border border-red-800/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {searched && !loading && !error && results.length === 0 && (
        <div className="mt-3 rounded-xl border border-gray-800/60 bg-[#141b2d] px-4 py-8 text-center text-sm text-gray-500">
          No se encontraron resultados para &ldquo;{query}&rdquo;
        </div>
      )}

      {results.length > 0 && (
        <div className="mt-3 overflow-hidden rounded-xl border border-gray-800/60 bg-[#141b2d]">
          <div className="grid grid-cols-6 gap-2 border-b border-gray-800/60 bg-[#0f172a] px-4 py-2.5 text-xs font-semibold text-gray-500">
            <span>Ticker</span>
            <span className="col-span-2">Nombre</span>
            <span>Tipo</span>
            <span>Precio</span>
            <span>Var.</span>
          </div>
          {results.map((asset) => (
            <Link
              key={asset.ticker}
              href={`/asset/${asset.ticker}`}
              className="grid grid-cols-6 gap-2 border-b border-gray-800/40 px-4 py-2.5 text-sm last:border-0 transition-colors hover:bg-white/[0.03]"
            >
              <span className="font-medium text-brand-400">{asset.ticker}</span>
              <span className="col-span-2 truncate text-gray-300">{asset.name}</span>
              <span className="capitalize text-gray-500">{asset.type}</span>
              <span className="text-gray-300">
                {asset.price != null
                  ? `${asset.price.toLocaleString()} ${asset.currency || ""}`
                  : "—"}
              </span>
              <span
                className={
                  asset.change_pct != null
                    ? asset.change_pct >= 0
                      ? "metric-up"
                      : "metric-down"
                    : ""
                }
              >
                {asset.change_pct != null
                  ? `${asset.change_pct >= 0 ? "+" : ""}${asset.change_pct.toFixed(2)}%`
                  : "—"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
