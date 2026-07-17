"use client"

import { useState, useEffect, useRef } from "react"
import { useTranslations } from "next-intl"
import { api, type AssetResult, type AssetCreateInput } from "@/lib/api"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"

interface Props {
  open: boolean
  portfolioId: string
  existingSymbols?: string[]
  onClose: () => void
  onAdded: () => void
}

// Chips de acceso rápido a las criptos más buscadas. No es un allowlist: el
// backend acepta cualquier ticker con forma "XXX-USD" (ver asset_service._is_crypto),
// así que cualquier otra cripto puede añadirse escribiendo su ticker directamente.
const POPULAR_CRYPTO: AssetResult[] = [
  { ticker: "BTC-USD", name: "Bitcoin", type: "crypto", price: null, currency: "USD", change_pct: null },
  { ticker: "ETH-USD", name: "Ethereum", type: "crypto", price: null, currency: "USD", change_pct: null },
  { ticker: "SOL-USD", name: "Solana", type: "crypto", price: null, currency: "USD", change_pct: null },
  { ticker: "XRP-USD", name: "XRP", type: "crypto", price: null, currency: "USD", change_pct: null },
  { ticker: "ADA-USD", name: "Cardano", type: "crypto", price: null, currency: "USD", change_pct: null },
  { ticker: "DOGE-USD", name: "Dogecoin", type: "crypto", price: null, currency: "USD", change_pct: null },
  { ticker: "BNB-USD", name: "BNB", type: "crypto", price: null, currency: "USD", change_pct: null },
  { ticker: "LTC-USD", name: "Litecoin", type: "crypto", price: null, currency: "USD", change_pct: null },
]

// Ticker cripto genérico escrito a mano, ej: "DOT-USD" o "dot-usd"
const RAW_CRYPTO_TICKER = /^[A-Z0-9]{2,10}-USD$/

function formatPrice(price: number | null, currency: string | null, numberLocale: string) {
  if (price == null) return "—"
  return `${formatNumber(price, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency || ""}`.trim()
}

function ChangePct({ value }: { value: number | null }) {
  const numberLocale = useNumberLocale()
  if (value == null) return <span className="text-on-surface-variant">—</span>
  return (
    <span className={value >= 0 ? "metric-up" : "metric-down"}>
      {value >= 0 ? "+" : ""}{formatNumber(value, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
    </span>
  )
}

export default function AddAssetModal({ open, portfolioId, existingSymbols = [], onClose, onAdded }: Props) {
  const t = useTranslations("portfolio.add_asset")
  const numberLocale = useNumberLocale()
  const owned = new Set(existingSymbols.map((s) => s.toUpperCase()))
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<AssetResult[]>([])
  const [selected, setSelected] = useState<AssetResult | null>(null)
  const [quantity, setQuantity] = useState("")
  const [avgPrice, setAvgPrice] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const seqRef = useRef(0)

  useEffect(() => {
    if (!open) {
      setQuery("")
      setResults([])
      setSelected(null)
      setQuantity("")
      setAvgPrice("")
      setError(null)
    }
  }, [open])

  useEffect(() => {
    if (query.length < 2) { setResults([]); return }
    clearTimeout(debounceRef.current)
    const seq = ++seqRef.current
    debounceRef.current = setTimeout(() => {
      const q = query.trim().toLowerCase()
      const cryptoMatches = POPULAR_CRYPTO.filter(
        (c) => c.name.toLowerCase().includes(q) || c.ticker.toLowerCase().startsWith(q)
      )
      // Ticker cripto escrito a mano que no está en la lista de accesos rápidos
      const rawTicker = query.trim().toUpperCase()
      if (RAW_CRYPTO_TICKER.test(rawTicker) && !cryptoMatches.some((c) => c.ticker === rawTicker)) {
        cryptoMatches.push({ ticker: rawTicker, name: rawTicker, type: "crypto", price: null, currency: "USD", change_pct: null })
      }
      api.searchAssets(query)
        .then((data) => {
          if (seqRef.current !== seq) return // respuesta obsoleta
          setResults([...cryptoMatches, ...data.results])
        })
        .catch(() => {
          if (seqRef.current !== seq) return
          setResults(cryptoMatches)
        })
    }, 300)
    return () => clearTimeout(debounceRef.current)
  }, [query])

  const handleAdd = async () => {
    if (!selected || !quantity) return
    setLoading(true)
    setError(null)
    try {
      const isCrypto = selected.type === "crypto" || selected.ticker.endsWith("-USD")
      const data: AssetCreateInput = {
        symbol: selected.ticker,
        asset_type: isCrypto ? "crypto" : selected.type || "stock",
        name: selected.name,
        quantity: parseFloat(quantity),
        avg_buy_price: avgPrice ? parseFloat(avgPrice) : undefined,
        currency: selected.currency || "USD",
      }
      await api.addAsset(portfolioId, data)
      onAdded()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : t("err_add"))
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="card w-full max-w-xl p-8 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-headline-md text-headline-md text-ink-primary" style={{ fontSize: "20px" }}>{t("title")}</h3>
          <button onClick={onClose} className="text-on-surface-variant hover:text-ink-primary">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {!selected ? (
          <>
            <p className="text-on-surface-variant text-sm">
              {t("instruction")}
            </p>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("search_placeholder")}
              className="input"
              autoFocus
            />
            <div className="flex items-center gap-2 flex-wrap">
              <span className="label-caps" style={{ opacity: 0.6 }}>{t("crypto_shortcuts")}</span>
              {POPULAR_CRYPTO.map((c) => {
                const isOwned = owned.has(c.ticker)
                return (
                  <button
                    key={c.ticker}
                    onClick={() => !isOwned && setSelected(c)}
                    disabled={isOwned}
                    title={isOwned ? t("already_owned") : undefined}
                    className={`rounded-full border px-3 py-1 text-xs transition-colors ${isOwned
                      ? "border-divider text-on-surface-variant opacity-40 cursor-not-allowed"
                      : "border-divider text-on-surface-variant hover:border-accent-terra hover:text-accent-terra"
                      }`}
                  >
                    {c.name}{isOwned ? " ✓" : ""}
                  </button>
                )
              })}
            </div>
            {results.length > 0 && (
              <div className="max-h-64 overflow-y-auto space-y-1">
                {results.map((r) => {
                  const isOwned = owned.has(r.ticker.toUpperCase())
                  return (
                    <button
                      key={r.ticker}
                      onClick={() => !isOwned && setSelected(r)}
                      disabled={isOwned}
                      title={isOwned ? t("already_owned_hint") : undefined}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded transition-colors text-left ${isOwned ? "opacity-40 cursor-not-allowed" : "hover:bg-surface-container"
                        }`}
                    >
                      <div className="min-w-0">
                        <span className="data-value-sm">{r.ticker}</span>
                        <span className="ml-2 text-on-surface-variant text-sm truncate">{r.name}</span>
                        <span className="label-caps ml-2">{r.type}</span>
                        {isOwned && <span className="label-caps ml-2 text-accent-terra">{t("in_portfolio")}</span>}
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        <p className="data-value-sm">{formatPrice(r.price, r.currency, numberLocale)}</p>
                        <p className="text-xs"><ChangePct value={r.change_pct} /></p>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 p-3 bg-surface-container rounded">
              <span className="data-value-sm">{selected.ticker}</span>
              <span className="text-on-surface-variant text-sm">{selected.name}</span>
              <button onClick={() => setSelected(null)} className="ml-auto text-xs text-accent-terra hover:underline">{t("btn_change")}</button>
            </div>
            <div>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder={t("qty_placeholder")}
                min="0"
                step="any"
                className="input"
              />
              <p className="text-on-surface-variant text-xs mt-1">
                {t("qty_hint")}
              </p>
            </div>
            <div>
              <input
                type="number"
                value={avgPrice}
                onChange={(e) => setAvgPrice(e.target.value)}
                placeholder={t("price_placeholder")}
                min="0"
                step="any"
                className="input"
              />
              <p className="text-on-surface-variant text-xs mt-1">
                {t("price_hint")}
              </p>
            </div>
            {error && <p className="text-error text-sm">{error}</p>}
            <button
              onClick={handleAdd}
              disabled={!quantity || parseFloat(quantity) <= 0 || loading}
              className="btn-primary w-full"
            >
              {loading ? t("btn_adding") : t("btn_add")}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
