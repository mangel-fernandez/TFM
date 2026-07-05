"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { api, type PortfolioOut, type PortfolioAssetOut, type PortfolioResponse } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import AddAssetModal from "@/components/portfolio/AddAssetModal"
import RiskTab from "@/components/portfolio/RiskTab"
import StressTestTab from "@/components/portfolio/StressTestTab"
import RebalanceTab from "@/components/portfolio/RebalanceTab"

const TABS = [
  { key: "holdings", label: "Holdings" },
  { key: "risk", label: "Riesgo" },
  { key: "stress", label: "Stress Test" },
  { key: "rebalance", label: "Rebalanceo" },
] as const
type TabKey = (typeof TABS)[number]["key"]

function fmtPct(n: number | null | undefined): string {
  if (n == null) return "—"
  const v = (n * 100).toFixed(1)
  return n >= 0 ? `+${v}%` : `${v}%`
}

export default function PortfolioPage() {
  const { user } = useAuth()

  // ── Authenticated mode state ──────────────────
  const [portfolios, setPortfolios] = useState<PortfolioOut[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [assets, setAssets] = useState<PortfolioAssetOut[]>([])
  const [activeTab, setActiveTab] = useState<TabKey>("holdings")
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [loadingPortfolios, setLoadingPortfolios] = useState(false)

  // ── Create portfolio state ────────────────────
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newName, setNewName] = useState("")
  const [newCurrency, setNewCurrency] = useState("EUR")
  const [newBenchmark, setNewBenchmark] = useState("SPY")
  const [createError, setCreateError] = useState<string | null>(null)

  // ── Edit portfolio state ──────────────────────
  const [editingPortfolio, setEditingPortfolio] = useState(false)
  const [editName, setEditName] = useState("")

  // ── Edit asset state ──────────────────────────
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null)
  const [editAssetQty, setEditAssetQty] = useState("")

  // ── Delete confirmation ───────────────────────
  const [confirmDelete, setConfirmDelete] = useState<"portfolio" | "asset" | null>(null)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)

  // ── Simulation mode state ─────────────────────
  const [simHoldings, setSimHoldings] = useState<{ ticker: string; weight: string }[]>([])
  const [simTickerInput, setSimTickerInput] = useState("")
  const [simWeightInput, setSimWeightInput] = useState("")
  const [simResult, setSimResult] = useState<PortfolioResponse | null>(null)
  const [simLoading, setSimLoading] = useState(false)
  const [simError, setSimError] = useState<string | null>(null)

  const selected = portfolios.find((p) => p.id === selectedId) || null

  // ── Load portfolios ───────────────────────────
  const loadPortfolios = useCallback(async () => {
    if (!user) return
    setLoadingPortfolios(true)
    try {
      const data = await api.listPortfolios()
      setPortfolios(data)
      if (data.length > 0) {
        const def = data.find((p) => p.is_default) || data[0]
        setSelectedId(def.id)
      }
    } catch {
      // ignore
    } finally {
      setLoadingPortfolios(false)
    }
  }, [user])

  useEffect(() => { loadPortfolios() }, [loadPortfolios])

  // ── Load assets when selection changes ────────
  const loadAssets = useCallback(async (portfolioId: string) => {
    try {
      const data = await api.getPortfolioAssets(portfolioId)
      setAssets(data)
    } catch {
      setAssets([])
    }
  }, [])

  useEffect(() => {
    if (selectedId) loadAssets(selectedId)
  }, [selectedId, loadAssets])

  // ── Portfolio CRUD handlers ───────────────────
  const handleCreate = async () => {
    if (!newName.trim()) return
    setCreateError(null)
    try {
      const created = await api.createPortfolio({ name: newName.trim(), currency: newCurrency, benchmark: newBenchmark })
      setPortfolios((prev) => [...prev, created])
      setSelectedId(created.id)
      setShowCreateForm(false)
      setNewName("")
      setAssets([])
    } catch (e) {
      setCreateError(e instanceof Error ? e.message : "Error al crear cartera")
    }
  }

  const handleUpdatePortfolio = async () => {
    if (!selectedId || !editName.trim()) return
    try {
      const updated = await api.updatePortfolio(selectedId, { name: editName.trim() })
      setPortfolios((prev) => prev.map((p) => (p.id === selectedId ? { ...p, ...updated } : p)))
      setEditingPortfolio(false)
    } catch { /* ignore */ }
  }

  const handleDeletePortfolio = async () => {
    if (!selectedId) return
    try {
      await api.deletePortfolio(selectedId)
      const remaining = portfolios.filter((p) => p.id !== selectedId)
      setPortfolios(remaining)
      setSelectedId(remaining.length > 0 ? remaining[0].id : null)
      setConfirmDelete(null)
    } catch { /* ignore */ }
  }

  // ── Asset CRUD handlers ───────────────────────
  const handleUpdateAsset = async (assetId: string) => {
    if (!selectedId || !editAssetQty) return
    try {
      const updated = await api.updateAsset(selectedId, assetId, { quantity: parseFloat(editAssetQty) })
      setAssets((prev) => prev.map((a) => (a.id === assetId ? { ...a, ...updated } : a)))
      setEditingAssetId(null)
    } catch { /* ignore */ }
  }

  const handleDeleteAsset = async () => {
    if (!selectedId || !deleteTargetId) return
    try {
      await api.deleteAsset(selectedId, deleteTargetId)
      setAssets((prev) => prev.filter((a) => a.id !== deleteTargetId))
      setConfirmDelete(null)
      setDeleteTargetId(null)
    } catch { /* ignore */ }
  }

  // ── Simulation handlers ───────────────────────
  const addSimHolding = () => {
    const t = simTickerInput.trim().toUpperCase()
    const w = parseFloat(simWeightInput)
    if (!t || isNaN(w) || w <= 0) return
    setSimHoldings((prev) => {
      const existing = prev.find((h) => h.ticker === t)
      if (existing) return prev.map((h) => h.ticker === t ? { ...h, weight: String(parseFloat(h.weight) + w) } : h)
      return [...prev, { ticker: t, weight: simWeightInput }]
    })
    setSimTickerInput("")
    setSimWeightInput("")
  }

  const analyzeSimulation = async () => {
    if (simHoldings.length === 0) return
    setSimLoading(true)
    setSimError(null)
    try {
      const payload = simHoldings.map((h) => ({ ticker: h.ticker, weight: parseFloat(h.weight) }))
      const data = await api.analyzePortfolio(payload)
      setSimResult(data)
      sessionStorage.setItem("portfolio_analysis", JSON.stringify(data))
    } catch (e) {
      setSimError(e instanceof Error ? e.message : "Error al analizar cartera")
    } finally {
      setSimLoading(false)
    }
  }

  // ── Holdings for risk tab ─────────────────────
  const holdingsForRisk = useMemo(() => {
    if (assets.length > 0) {
      const valued = assets.map((a) => ({
        ticker: a.symbol,
        value: (a.current_price ?? a.avg_buy_price ?? 0) * a.quantity,
      }))
      const total = valued.reduce((s, v) => s + v.value, 0)
      return valued.map((v) => ({ ticker: v.ticker, weight: total > 0 ? v.value / total : 0 }))
    }
    return simResult?.holdings.map((h) => ({ ticker: h.ticker, weight: h.weight })) ?? []
  }, [assets, simResult])

  // ══════════════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════════════

  // ── Simulation mode (anonymous or toggle) ─────
  if (!user) {
    return (
      <div className="animate-fade-in space-y-8">
        <header>
          <h1 className="font-headline-md text-headline-md text-ink-primary">Simulación de cartera</h1>
          <p className="mt-1 font-body-md text-body-md text-on-surface-variant">
            Construye una cartera y analiza métricas de riesgo-retorno
          </p>
        </header>

        <div className="card p-5 border-l-4 border-accent-terra">
          <p className="font-body-md text-body-md text-on-surface-variant">
            <Link href="/signup" className="text-accent-terra font-semibold hover:underline">Regístrate</Link>
            {" "}para guardar tus carteras, acceder al análisis de riesgo avanzado y herramientas de rebalanceo.
          </p>
        </div>

        <section className="card p-5">
          <h2 className="mb-4 label-caps">Añadir activos</h2>
          <div className="flex flex-wrap gap-3">
            <input type="text" value={simTickerInput} onChange={(e) => setSimTickerInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addSimHolding()} placeholder="Ticker (ej: AAPL)" className="input flex-1" />
            <input type="number" value={simWeightInput} onChange={(e) => setSimWeightInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addSimHolding()} placeholder="Peso %" min="0" max="100" className="input w-28" />
            <button onClick={addSimHolding} disabled={!simTickerInput.trim() || !simWeightInput} className="btn-primary">Añadir</button>
          </div>

          {simHoldings.length > 0 && (
            <div className="mt-4 space-y-1">
              {simHoldings.map((h) => (
                <div key={h.ticker} className="flex items-center justify-between rounded bg-surface-container px-3 py-2 text-sm">
                  <span className="data-value-sm">{h.ticker}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-on-surface-variant">{h.weight}%</span>
                    <button onClick={() => setSimHoldings((p) => p.filter((x) => x.ticker !== h.ticker))} className="text-xs text-error hover:underline">Eliminar</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button onClick={analyzeSimulation} disabled={simHoldings.length === 0 || simLoading} className="btn-primary mt-4 w-full">
            {simLoading ? "Analizando..." : "Analizar cartera"}
          </button>
        </section>

        {simError && <div className="rounded border border-error/40 bg-negative-subtle px-4 py-3 text-error text-sm">{simError}</div>}

        {simResult && (
          <section className="card p-5">
            <h2 className="mb-4 label-caps">Métricas de cartera</h2>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-5">
              <MetricItem label="Sharpe Ratio" value={simResult.sharpe_ratio?.toFixed(2) ?? "—"} />
              <MetricItem label="Volatilidad" value={fmtPct(simResult.annualized_volatility)} />
              <MetricItem label="Máx. Drawdown" value={fmtPct(simResult.max_drawdown)} />
              <MetricItem label="Retorno total" value={fmtPct(simResult.total_return)} />
              <MetricItem label="HHI" value={simResult.hhi?.toFixed(2) ?? "—"} />
            </div>
          </section>
        )}
      </div>
    )
  }

  // ── Authenticated mode ────────────────────────
  return (
    <div className="animate-fade-in space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="font-headline-md text-headline-md text-ink-primary">Mis carteras</h1>
        <button onClick={() => setShowCreateForm(true)} className="btn-primary">
          <span className="material-symbols-outlined text-[18px] mr-1">add</span>
          Nueva cartera
        </button>
      </header>

      {/* Create form */}
      {showCreateForm && (
        <div className="card p-5 space-y-3">
          <h3 className="label-caps">Crear cartera</h3>
          <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nombre de la cartera" className="input" autoFocus />
          <div className="flex gap-3">
            <select value={newCurrency} onChange={(e) => setNewCurrency(e.target.value)} className="input w-28">
              <option value="EUR">EUR</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
            </select>
            <input type="text" value={newBenchmark} onChange={(e) => setNewBenchmark(e.target.value)} placeholder="Benchmark" className="input flex-1" />
          </div>
          {createError && <p className="text-error text-sm">{createError}</p>}
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={!newName.trim()} className="btn-primary">Crear</button>
            <button onClick={() => { setShowCreateForm(false); setCreateError(null) }} className="btn-secondary">Cancelar</button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loadingPortfolios && portfolios.length === 0 && !showCreateForm && (
        <div className="card p-8 text-center space-y-4">
          <span className="material-symbols-outlined text-accent-terra text-[48px]">pie_chart</span>
          <p className="font-body-md text-body-md text-on-surface-variant">No tienes carteras todavía</p>
          <button onClick={() => setShowCreateForm(true)} className="btn-primary mx-auto">Crear tu primera cartera</button>
        </div>
      )}

      {/* Portfolio selector */}
      {portfolios.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          {portfolios.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className={`px-4 py-2 rounded transition-colors ${
                selectedId === p.id
                  ? "bg-ink-primary text-paper-base font-bold"
                  : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      {/* Selected portfolio workspace */}
      {selected && (
        <>
          {/* Sidebar info */}
          <div className="card p-5">
            <div className="flex items-center justify-between">
              {editingPortfolio ? (
                <div className="flex items-center gap-2 flex-1">
                  <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="input flex-1" />
                  <button onClick={handleUpdatePortfolio} className="btn-primary text-sm">Guardar</button>
                  <button onClick={() => setEditingPortfolio(false)} className="btn-secondary text-sm">Cancelar</button>
                </div>
              ) : (
                <>
                  <div>
                    <h2 className="font-headline-md text-headline-md text-ink-primary" style={{ fontSize: "20px" }}>{selected.name}</h2>
                    <p className="text-on-surface-variant text-sm mt-1">
                      {selected.asset_count} activos · {selected.currency} {selected.benchmark ? `· vs ${selected.benchmark}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button aria-label="Editar cartera" onClick={() => { setEditingPortfolio(true); setEditName(selected.name) }} className="text-on-surface-variant hover:text-ink-primary">
                      <span className="material-symbols-outlined text-[20px]">edit</span>
                    </button>
                    <button aria-label="Eliminar cartera" onClick={() => { setConfirmDelete("portfolio"); setDeleteTargetId(selectedId) }} className="text-on-surface-variant hover:text-error">
                      <span className="material-symbols-outlined text-[20px]">delete</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-4 border-b border-divider pb-2">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`label-caps pb-2 border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? "text-ink-primary border-accent-terra font-bold"
                    : "text-on-surface-variant border-transparent hover:text-ink-primary"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          {activeTab === "holdings" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => setAddModalOpen(true)} className="btn-primary">
                  <span className="material-symbols-outlined text-[18px] mr-1">add</span>
                  Añadir activo
                </button>
              </div>

              {assets.length === 0 ? (
                <div className="card p-8 text-center">
                  <p className="text-on-surface-variant font-body-md">Esta cartera no tiene activos todavía</p>
                  <button onClick={() => setAddModalOpen(true)} className="btn-primary mt-4">Añadir tu primer activo</button>
                </div>
              ) : (
                <div className="card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-paper-base">
                          <th className="label-caps px-4 py-2.5 text-left">Símbolo</th>
                          <th className="label-caps px-4 py-2.5 text-left">Nombre</th>
                          <th className="label-caps px-4 py-2.5 text-left">Tipo</th>
                          <th className="label-caps px-4 py-2.5 text-right">Cantidad</th>
                          <th className="label-caps px-4 py-2.5 text-right">Precio actual</th>
                          <th className="label-caps px-4 py-2.5 text-right">Ganancia</th>
                          <th className="label-caps px-4 py-2.5 text-center">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-divider">
                        {assets.map((a) => (
                          <tr key={a.id} className="transition-colors hover:bg-surface-container">
                            <td className="px-4 py-2.5 data-value-sm">{a.symbol}</td>
                            <td className="px-4 py-2.5 text-on-surface-variant">{a.name || "—"}</td>
                            <td className="px-4 py-2.5"><span className="label-caps">{a.asset_type}</span></td>
                            <td className="px-4 py-2.5 text-right">
                              {editingAssetId === a.id ? (
                                <input type="number" value={editAssetQty} onChange={(e) => setEditAssetQty(e.target.value)} className="input w-20 text-right" />
                              ) : (
                                <span className="data-value-sm">{a.quantity}</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right data-value-sm">
                              {a.current_price != null ? `$${a.current_price.toLocaleString("en-US", { minimumFractionDigits: 2 })}` : "—"}
                            </td>
                            <td className={`px-4 py-2.5 text-right ${a.gain_pct != null && a.gain_pct >= 0 ? "metric-up" : "metric-down"}`}>
                              {a.gain_pct != null ? fmtPct(a.gain_pct) : "—"}
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                {editingAssetId === a.id ? (
                                  <>
                                    <button onClick={() => handleUpdateAsset(a.id)} className="text-xs text-positive hover:underline">Guardar</button>
                                    <button onClick={() => setEditingAssetId(null)} className="text-xs text-on-surface-variant hover:underline ml-2">Cancelar</button>
                                  </>
                                ) : (
                                  <>
                                    <button aria-label="Editar" onClick={() => { setEditingAssetId(a.id); setEditAssetQty(String(a.quantity)) }} className="text-on-surface-variant hover:text-ink-primary">
                                      <span className="material-symbols-outlined text-[16px]">edit</span>
                                    </button>
                                    <button aria-label="Eliminar activo" onClick={() => { setConfirmDelete("asset"); setDeleteTargetId(a.id) }} className="text-on-surface-variant hover:text-error">
                                      <span className="material-symbols-outlined text-[16px]">delete</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "risk" && <RiskTab holdings={holdingsForRisk} />}
          {activeTab === "stress" && <StressTestTab portfolioId={selected.id} />}
          {activeTab === "rebalance" && <RebalanceTab portfolioId={selected.id} assets={assets} />}
        </>
      )}

      {/* Add asset modal */}
      {selectedId && (
        <AddAssetModal
          open={addModalOpen}
          portfolioId={selectedId}
          onClose={() => setAddModalOpen(false)}
          onAdded={() => loadAssets(selectedId)}
        />
      )}

      {/* Delete confirmation dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="card p-6 max-w-sm w-full space-y-4">
            <h3 className="font-headline-md text-ink-primary" style={{ fontSize: "18px" }}>
              {confirmDelete === "portfolio" ? "¿Eliminar cartera?" : "¿Eliminar activo?"}
            </h3>
            <p className="text-on-surface-variant text-sm">Esta acción no se puede deshacer.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setConfirmDelete(null); setDeleteTargetId(null) }} className="btn-secondary">Cancelar</button>
              <button
                onClick={confirmDelete === "portfolio" ? handleDeletePortfolio : handleDeleteAsset}
                className="btn-primary bg-error"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function MetricItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="label-caps">{label}</p>
      <p className="mt-1.5 data-value">{value}</p>
    </div>
  )
}
