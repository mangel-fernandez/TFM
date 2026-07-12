"use client"

/**
 * Buscador global del Topbar (F-016).
 *
 * Overlay tipo command-palette: Ctrl/Cmd+K, búsqueda live con debounce contra
 * /assets/search (que ya devuelve precio y variación), navegación por teclado
 * accesible y búsquedas recientes en localStorage con precios refrescados vía
 * batchAssets y sparkline vía assetHistory (degradación silenciosa).
 * Spec: proyecto/docs/specs/topbar-global-search.md
 */
import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { api, type AssetDetail, type AssetResult } from "@/lib/api"
import Sparkline from "./Sparkline"
import { useCurrency } from "@/components/providers/CurrencyProvider"
import AssetLogo from "@/components/ui/AssetLogo"

const RECENTS_KEY = "topbar-recent-searches"
const MAX_RECENTS = 5
const DEBOUNCE_MS = 300

interface RecentAsset {
  ticker: string
  name: string
  type: string
}

function loadRecents(): RecentAsset[] {
  try {
    const raw = localStorage.getItem(RECENTS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((r): r is RecentAsset => !!r && typeof (r as RecentAsset).ticker === "string")
      .slice(0, MAX_RECENTS)
  } catch {
    return []
  }
}

function saveRecent(asset: RecentAsset): RecentAsset[] {
  const next = [
    asset,
    ...loadRecents().filter((r) => r.ticker !== asset.ticker),
  ].slice(0, MAX_RECENTS)
  try {
    localStorage.setItem(RECENTS_KEY, JSON.stringify(next))
  } catch {
    /* modo privado / cuota: la lista simplemente no persiste */
  }
  return next
}


function ChangePct({ value }: { value: number | null | undefined }) {
  if (value == null) return <span className="text-on-surface-variant">—</span>
  return (
    <span className={value >= 0 ? "metric-up" : "metric-down"}>
      {value >= 0 ? "+" : ""}
      {value.toFixed(2)}%
    </span>
  )
}

export default function GlobalSearch() {
  const router = useRouter()
  const { formatCurrency } = useCurrency()
  const t = useTranslations("topbar")
  const ts = useTranslations("global_search")
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const seqRef = useRef(0)

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<AssetResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searched, setSearched] = useState(false)
  const [active, setActive] = useState(0)
  const [recents, setRecents] = useState<RecentAsset[]>([])
  const [quotes, setQuotes] = useState<Record<string, AssetDetail>>({})
  const [sparks, setSparks] = useState<Record<string, number[]>>({})

  const isSearchMode = query.trim().length >= 2
  const items: RecentAsset[] = isSearchMode ? results : recents

  // ── R-001: atajo global Ctrl/Cmd+K y Esc ────────────────────────────────
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen(true)
        inputRef.current?.focus()
      } else if (e.key === "Escape") {
        setOpen(false)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  // ── R-001: click fuera cierra ───────────────────────────────────────────
  useEffect(() => {
    if (!open) return
    function onDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [open])

  // ── R-002: búsqueda live con debounce y guarda de fuera-de-orden ────────
  useEffect(() => {
    if (!open) return
    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      setSearched(false)
      setError(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const seq = ++seqRef.current
    const timer = setTimeout(async () => {
      try {
        const data = await api.searchAssets(q)
        if (seqRef.current !== seq) return // respuesta obsoleta
        setResults(data.results)
        setSearched(true)
        setActive(0)
      } catch (e) {
        if (seqRef.current !== seq) return
        setError(e instanceof Error ? e.message : "Error al buscar")
        setResults([])
      } finally {
        if (seqRef.current === seq) setLoading(false)
      }
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query, open])

  // ── R-005/R-006: recientes con precios refrescados y sparklines ─────────
  useEffect(() => {
    if (!open) return
    const rec = loadRecents()
    setRecents(rec)
    setActive(0)
    if (rec.length === 0) return
    const tickers = rec.map((r) => r.ticker)
    api
      .batchAssets(tickers)
      .then((details) => {
        const map: Record<string, AssetDetail> = {}
        for (const d of details) map[d.ticker] = d
        setQuotes(map)
      })
      .catch(() => {
        /* precios no disponibles: filas con "—" */
      })
    for (const t of tickers) {
      api
        .assetHistory(t, "1mo")
        .then((hist) => {
          setSparks((prev) => ({ ...prev, [t]: hist.map((h) => h.close) }))
        })
        .catch(() => {
          /* R-006: degradación silenciosa, fila sin sparkline */
        })
    }
  }, [open])

  function navigateTo(asset: RecentAsset) {
    setRecents(saveRecent({ ticker: asset.ticker, name: asset.name, type: asset.type }))
    setOpen(false)
    setQuery("")
    router.push(`/asset/${encodeURIComponent(asset.ticker)}`)
  }

  function clearRecents() {
    try {
      localStorage.removeItem(RECENTS_KEY)
    } catch {
      /* silencioso */
    }
    setRecents([])
  }

  // ── R-004: teclado ↑/↓/Enter ────────────────────────────────────────────
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, Math.max(items.length - 1, 0)))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === "Enter") {
      const item = items[active]
      if (item) navigateTo(item)
    } else if (e.key === "Escape") {
      setOpen(false)
    }
  }

  const listboxId = "global-search-listbox"

  return (
    <div ref={rootRef} className="relative">
      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px] pointer-events-none">
        search
      </span>
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label="Buscar activos"
        placeholder={t("search_placeholder")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className={`input pl-10 w-80 lg:w-96 ${query ? "pr-4" : "pr-14"}`}
      />
      {/* El hint se oculta al teclear para no pisar el texto del usuario. */}
      {!query && (
        <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-divider px-1.5 py-0.5 text-[10px] text-on-surface-variant pointer-events-none">
          Ctrl+K
        </kbd>
      )}

      {open && (
        <div className="absolute left-0 top-full mt-2 w-[28rem] max-w-[80vw] z-40 card shadow-lg overflow-hidden">
          {/* ── Modo búsqueda ── */}
          {isSearchMode ? (
            <>
              {loading && (
                <p className="px-4 py-3 text-sm text-on-surface-variant">{ts("searching")}</p>
              )}
              {error && !loading && (
                <p role="alert" className="px-4 py-3 text-sm text-error">
                  {error}
                </p>
              )}
              {!loading && !error && searched && results.length === 0 && (
                <p className="px-4 py-6 text-center text-sm text-on-surface-variant">
                  {ts("error")} &ldquo;{query.trim()}&rdquo;
                </p>
              )}
              {!error && results.length > 0 && (
                <ul id={listboxId} role="listbox" aria-label="Resultados de búsqueda">
                  {results.map((asset, i) => (
                    <li
                      key={asset.ticker}
                      id={`gs-option-${i}`}
                      role="option"
                      aria-selected={active === i}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => navigateTo(asset)}
                      onMouseEnter={() => setActive(i)}
                      className={`flex cursor-pointer items-center justify-between gap-3 border-b border-divider px-4 py-2.5 last:border-0 ${active === i ? "bg-surface-container" : ""
                        }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AssetLogo ticker={asset.ticker} size={32} />
                        <div className="flex flex-col">
                          <p className="text-sm font-medium text-ink-primary truncate">
                            {asset.name}
                          </p>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            <span className="text-accent-terra font-bold">{asset.ticker}</span>
                            <span className="ml-2 capitalize opacity-70">{asset.type}</span>
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="data-value-sm text-ink-primary">
                          {asset.price != null ? formatCurrency(asset.price, 2) : "—"}
                        </p>
                        <p className="text-xs">
                          <ChangePct value={asset.change_pct} />
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            /* ── Modo recientes ── */
            <>
              {recents.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-on-surface-variant">
                  {t("search_placeholder")}
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-between border-b border-divider px-4 py-2">
                    <span className="label-caps">{ts("recent_searches")}</span>
                    <button
                      type="button"
                      onClick={clearRecents}
                      className="text-xs font-medium text-on-surface-variant hover:text-ink-primary transition-colors"
                    >
                      {ts("clear")}
                    </button>
                  </div>
                  <ul id={listboxId} role="listbox" aria-label={ts("recent_searches")}>
                    {recents.map((r, i) => {
                      const quote = quotes[r.ticker]
                      const closes = sparks[r.ticker]
                      return (
                        <li
                          key={r.ticker}
                          id={`gs-option-${i}`}
                          role="option"
                          aria-selected={active === i}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => navigateTo(r)}
                          onMouseEnter={() => setActive(i)}
                          className={`flex cursor-pointer items-center justify-between gap-3 border-b border-divider px-4 py-2.5 last:border-0 ${active === i ? "bg-surface-container" : ""
                            }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AssetLogo ticker={r.ticker} size={32} />
                            <div className="flex flex-col">
                              <p className="text-sm font-medium text-ink-primary truncate">
                                {r.name}
                              </p>
                              <p className="text-xs text-on-surface-variant mt-0.5">
                                <span className="text-accent-terra font-bold">{r.ticker}</span>
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            {closes && (
                              <Sparkline
                                closes={closes}
                                positive={(quote?.change_pct ?? 0) >= 0}
                              />
                            )}
                            <div className="text-right">
                              <p className="text-xs">
                                <ChangePct value={quote?.change_pct} />
                              </p>
                              <p className="data-value-sm text-ink-primary">
                                {quote?.price != null ? formatCurrency(quote.price, 2) : "—"}
                              </p>
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
