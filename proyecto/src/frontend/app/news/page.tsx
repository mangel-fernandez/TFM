"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { api, type NewsArticleOut } from "@/lib/api"

export default function NewsPage() {
  const [articles, setArticles] = useState<NewsArticleOut[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [searching, setSearching] = useState(false)
  const [fetching, setFetching] = useState(false)

  const loadRecent = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.recentNews()
      setArticles(data.results)
    } catch {
      setArticles([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRecent()
  }, [loadRecent])

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      await loadRecent()
      return
    }
    setSearching(true)
    try {
      const data = await api.searchNews(searchQuery)
      setArticles(data.results)
    } catch {
      setArticles([])
    } finally {
      setSearching(false)
    }
  }

  const handleFetch = async () => {
    setFetching(true)
    try {
      const data = await api.fetchNews(["^GSPC", "AAPL", "MSFT", "GOOGL", "TSLA"])
      alert(`Importadas ${data.fetched} noticias nuevas`)
      await loadRecent()
    } catch (e) {
      alert(e instanceof Error ? e.message : "Error al obtener noticias")
    } finally {
      setFetching(false)
    }
  }

  return (
    <div className="animate-fade-in space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Noticias financieras</h1>
          <p className="mt-1 text-sm text-gray-500">Búsqueda semántica de noticias</p>
        </div>
        <button onClick={handleFetch} disabled={fetching} className="btn-secondary text-xs">
          {fetching ? "Importando..." : "Importar noticias"}
        </button>
      </header>

      <div className="flex gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          placeholder="Buscar noticias semánticamente..."
          className="input"
        />
        <button onClick={handleSearch} disabled={searching} className="btn-primary">
          {searching ? "Buscando..." : "Buscar"}
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl border border-gray-800 bg-[#141b2d]" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="rounded-xl border border-gray-800/60 bg-[#141b2d] px-4 py-12 text-center text-sm text-gray-500">
          No hay noticias. Importa usando el botón superior.
        </div>
      ) : (
        <div className="space-y-2">
          {articles.map((a) => (
            <a
              key={a.url}
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card group flex items-start gap-4 p-4"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 text-sm">
                📰
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-200 transition-colors group-hover:text-brand-400">
                  {a.title}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {a.ticker && (
                    <Link
                      href={`/asset/${a.ticker}`}
                      onClick={(e) => e.stopPropagation()}
                      className="mr-2 font-medium text-brand-400 hover:text-brand-300"
                    >
                      {a.ticker}
                    </Link>
                  )}
                  {a.publisher}
                  {a.published_at && ` · ${new Date(a.published_at).toLocaleDateString()}`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {a.score != null && (
                  <span className="badge-blue">{((1 - a.score) * 100).toFixed(0)}%</span>
                )}
                <span className="text-xs text-gray-600">→</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
