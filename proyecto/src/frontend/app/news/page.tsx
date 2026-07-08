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
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null)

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
    setFeedback(null)
    try {
      const data = await api.fetchNews(["SPY", "AAPL", "MSFT", "GOOGL", "TSLA"])
      setFeedback({ type: "success", message: `Importadas ${data.fetched} noticias nuevas` })
      await loadRecent()
    } catch (e) {
      setFeedback({ type: "error", message: e instanceof Error ? e.message : "Error al obtener noticias" })
    } finally {
      setFetching(false)
      setTimeout(() => setFeedback(null), 4000)
    }
  }

  return (
    <div className="animate-fade-in space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-headline-md text-headline-md text-ink-primary">Noticias financieras</h1>
          <p className="mt-1 font-body-md text-body-md text-on-surface-variant">Búsqueda semántica de noticias</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <button onClick={handleFetch} disabled={fetching} className="btn-secondary text-xs transition-opacity hover:opacity-80">
            {fetching ? "Importando..." : "Importar noticias"}
          </button>
          <div className="h-4">
            {feedback && (
              <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full animate-fade-in ${feedback.type === 'success' ? 'bg-ink-primary/10 text-ink-primary' : 'bg-signal-error/10 text-signal-error'}`}>
                {feedback.message}
              </span>
            )}
          </div>
        </div>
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
            <div key={i} className="h-20 animate-pulse rounded card" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="card px-4 py-12 text-center font-body-md text-body-md text-on-surface-variant">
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
              <span className="material-symbols-outlined text-accent-terra text-[20px] mt-0.5 shrink-0">article</span>
              <div className="min-w-0 flex-1">
                <p className="font-body-md text-body-md text-ink-primary transition-colors group-hover:text-accent-terra">
                  {a.title}
                </p>
                <p className="mt-1 label-caps" style={{ opacity: 0.6 }}>
                  {a.ticker && (
                    <Link
                      href={`/asset/${a.ticker}`}
                      onClick={(e) => e.stopPropagation()}
                      className="mr-2 font-medium text-accent-terra hover:underline"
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
                  <span className="badge bg-accent-terra/10 text-accent-terra">{((1 - a.score) * 100).toFixed(0)}%</span>
                )}
                <span className="material-symbols-outlined text-outline text-[16px]">arrow_forward</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
