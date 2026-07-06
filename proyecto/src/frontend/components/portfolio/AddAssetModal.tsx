"use client"

import { useState, useEffect, useRef } from "react"
import { api, type AssetResult, type AssetCreateInput } from "@/lib/api"

interface Props {
  open: boolean
  portfolioId: string
  onClose: () => void
  onAdded: () => void
}

// Finnhub no devuelve tickers cripto estilo Yahoo (BTC-USD); son los únicos
// soportados por el backend, así que se ofrecen como acceso directo local.
const POPULAR_CRYPTO: AssetResult[] = [
  { ticker: "BTC-USD", name: "Bitcoin", type: "crypto", price: null, currency: "USD", change_pct: null },
  { ticker: "ETH-USD", name: "Ethereum", type: "crypto", price: null, currency: "USD", change_pct: null },
  { ticker: "SOL-USD", name: "Solana", type: "crypto", price: null, currency: "USD", change_pct: null },
]

export default function AddAssetModal({ open, portfolioId, onClose, onAdded }: Props) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<AssetResult[]>([])
  const [selected, setSelected] = useState<AssetResult | null>(null)
  const [quantity, setQuantity] = useState("")
  const [avgPrice, setAvgPrice] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)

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
    debounceRef.current = setTimeout(() => {
      const q = query.toLowerCase()
      const cryptoMatches = POPULAR_CRYPTO.filter(
        (c) => c.name.toLowerCase().includes(q) || c.ticker.toLowerCase().startsWith(q)
      )
      api.searchAssets(query)
        .then((data) => setResults([...cryptoMatches, ...data.results.slice(0, 8)]))
        .catch(() => setResults(cryptoMatches))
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
      setError(e instanceof Error ? e.message : "Error al añadir activo")
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="card w-full max-w-md p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-headline-md text-headline-md text-ink-primary" style={{ fontSize: "18px" }}>Añadir activo</h3>
          <button onClick={onClose} className="text-on-surface-variant hover:text-ink-primary">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {!selected ? (
          <>
            <p className="text-on-surface-variant text-xs">
              Busca acciones y ETFs por ticker o nombre (ej: AAPL, Vanguard), o usa los accesos directos de criptomonedas.
            </p>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar ticker o nombre..."
              className="input"
              autoFocus
            />
            <div className="flex items-center gap-2">
              <span className="label-caps" style={{ opacity: 0.6 }}>Cripto:</span>
              {POPULAR_CRYPTO.map((c) => (
                <button
                  key={c.ticker}
                  onClick={() => setSelected(c)}
                  className="rounded-full border border-divider px-3 py-1 text-xs text-on-surface-variant hover:border-accent-terra hover:text-accent-terra transition-colors"
                >
                  {c.name}
                </button>
              ))}
            </div>
            {results.length > 0 && (
              <div className="max-h-48 overflow-y-auto space-y-1">
                {results.map((r) => (
                  <button
                    key={r.ticker}
                    onClick={() => setSelected(r)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded hover:bg-surface-container transition-colors text-left"
                  >
                    <div>
                      <span className="data-value-sm">{r.ticker}</span>
                      <span className="ml-2 text-on-surface-variant text-sm">{r.name}</span>
                    </div>
                    <span className="label-caps">{r.type}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 p-3 bg-surface-container rounded">
              <span className="data-value-sm">{selected.ticker}</span>
              <span className="text-on-surface-variant text-sm">{selected.name}</span>
              <button onClick={() => setSelected(null)} className="ml-auto text-xs text-accent-terra hover:underline">Cambiar</button>
            </div>
            <div>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Cantidad"
                min="0"
                step="any"
                className="input"
              />
              <p className="text-on-surface-variant text-xs mt-1">
                Unidades que posees. Admite decimales (ej: 0.05 BTC).
              </p>
            </div>
            <div>
              <input
                type="number"
                value={avgPrice}
                onChange={(e) => setAvgPrice(e.target.value)}
                placeholder="Precio medio compra (opcional)"
                min="0"
                step="any"
                className="input"
              />
              <p className="text-on-surface-variant text-xs mt-1">
                Lo que pagaste de media por unidad — se usa para calcular tu ganancia o pérdida.
              </p>
            </div>
            {error && <p className="text-error text-sm">{error}</p>}
            <button
              onClick={handleAdd}
              disabled={!quantity || parseFloat(quantity) <= 0 || loading}
              className="btn-primary w-full"
            >
              {loading ? "Añadiendo..." : "Añadir"}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
