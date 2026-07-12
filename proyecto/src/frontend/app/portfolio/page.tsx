"use client"

import { Suspense, useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { api, type PortfolioOut, type PortfolioAssetOut, type PortfolioResponse } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import AddAssetModal from "@/components/portfolio/AddAssetModal"
import RiskTab from "@/components/portfolio/RiskTab"
import StressTestTab from "@/components/portfolio/StressTestTab"
import RebalanceTab from "@/components/portfolio/RebalanceTab"
import PerformanceChart from "@/components/portfolio/PerformanceChart"
import SearchBar from "@/components/SearchBar"
import { useTranslations } from "next-intl"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, ReferenceLine } from "recharts"
import { useCurrency } from "@/components/providers/CurrencyProvider"
import AssetLogo from "@/components/ui/AssetLogo"

const TABS = [
  { key: "holdings", label: "Holdings", hint: "Activos de la cartera con su precio actual y la ganancia frente a tu precio medio de compra." },
  { key: "risk", label: "Riesgo", hint: "Concentración (HHI), exposición por sectores y correlaciones entre tus activos." },
  { key: "stress", label: "Stress Test", hint: "Simula el impacto de escenarios de mercado (caídas por activo o sector) sobre el valor actual de la cartera." },
  { key: "rebalance", label: "Rebalanceo", hint: "Define pesos objetivo por activo y calcula las operaciones necesarias para alcanzarlos." },
] as const
type TabKey = (typeof TABS)[number]["key"]

// Benchmarks soportados: ETFs que replican los índices del monitor de mercado
const BENCHMARKS = [
  { value: "SPY", label: "SPY — S&P 500" },
  { value: "QQQ", label: "QQQ — Nasdaq-100" },
  { value: "DIA", label: "DIA — Dow Jones" },
] as const

function fmtPct(n: number | null | undefined): string {
  if (n == null) return "—"
  const v = (n * 100).toFixed(1)
  return n >= 0 ? `+${v}%` : `${v}%`
}

export default function PortfolioPage() {
  return (
    <Suspense fallback={null}>
      <PortfolioPageInner />
    </Suspense>
  )
}

function PortfolioPageInner() {
  const { user } = useAuth()
  const { formatCurrency } = useCurrency()
  const searchParams = useSearchParams()
  const requestedId = searchParams.get("id")
  const t = useTranslations("headers")
  const p = useTranslations("portfolio_empty")
  const m = useTranslations("metrics")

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
  const [editCurrency, setEditCurrency] = useState("EUR")
  const [editBenchmark, setEditBenchmark] = useState("SPY")

  // ── Edit asset state ──────────────────────────
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null)
  const [editAssetQty, setEditAssetQty] = useState("")

  // ── Delete confirmation ───────────────────────
  const [confirmDelete, setConfirmDelete] = useState<"portfolio" | "asset" | null>(null)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)

  // ── Simulation mode state ─────────────────────
  const [simHoldings, setSimHoldings] = useState<{ ticker: string; name?: string; weight: string }[]>([])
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
        const requested = requestedId ? data.find((p) => p.id === requestedId) : undefined
        const target = requested || data.find((p) => p.is_default) || data[0]
        setSelectedId(target.id)
      }
    } catch {
      // ignore
    } finally {
      setLoadingPortfolios(false)
    }
  }, [user, requestedId])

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
    // Cerrar cualquier edición abierta al cambiar de cartera: editingPortfolio
    // es un booleano global, no ligado al id — sin esto, el formulario seguía
    // mostrando editName/editBenchmark de la cartera anterior mientras la
    // cabecera ya reflejaba la recién seleccionada (bug reportado 2026-07-12).
    setEditingPortfolio(false)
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
      const updated = await api.updatePortfolio(selectedId, { name: editName.trim(), currency: editCurrency, benchmark: editBenchmark })
      setPortfolios((prev) => prev.map((p) => (p.id === selectedId ? { ...p, ...updated } : p)))
      setEditingPortfolio(false)
    } catch { /* ignore */ }
  }

  const handleSetDefault = async () => {
    if (!selectedId) return
    try {
      await api.updatePortfolio(selectedId, { is_default: true })
      setPortfolios((prev) => prev.map((p) => ({ ...p, is_default: p.id === selectedId })))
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
  const updateSimWeight = (ticker: string, weight: string) => {
    setSimHoldings((prev) => prev.map((h) => (h.ticker === ticker ? { ...h, weight } : h)))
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
        <header className="flex items-start md:items-center justify-between flex-col md:flex-row gap-4">
          <div className="flex items-baseline gap-2 flex-wrap">
            <h1 className="font-headline-md text-headline-md text-ink-primary">{t("sim_title")}</h1>
            <span className="text-on-surface-variant font-body-md text-body-md">{t("sim_subtitle")}</span>
          </div>
        </header>

        <div className="card overflow-hidden border border-status-gold/20 relative bg-surface-container-low mb-2">
          {/* Fondo sutil tipo gradiente premium */}
          <div className="absolute inset-0 bg-gradient-to-r from-status-gold/5 to-transparent pointer-events-none" />

          <div className="relative p-6 md:p-8 flex flex-col xl:flex-row items-start xl:items-center gap-6 justify-between">
            <div className="space-y-4 flex-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-gold/10 text-status-gold text-xs font-semibold uppercase tracking-wider border border-status-gold/20">
                <span className="material-symbols-outlined text-[14px]">workspace_premium</span>
                Simulador Invitado
              </span>
              <h2 className="text-2xl font-headline-md text-ink-primary tracking-tight">
                Profesionaliza el rendimiento de tus Inversiones
              </h2>
              <p className="text-sm text-on-surface-variant leading-relaxed max-w-2xl">
                Al crear una cuenta podrás guardar toda esta simulación en la nube y desbloquear el <strong className="text-ink-primary font-medium">Asistente IA Cuantitativo</strong>, una herramienta de grado institucional para la protección del capital y rebalanceo algebraico.
              </p>

              <div className="flex flex-wrap gap-x-6 gap-y-3 mt-4">
                <span className="flex items-center gap-2 text-xs font-medium text-ink-primary">
                  <span className="material-symbols-outlined text-[16px] text-positive">verified</span>
                  Gestión Multi-Cartera
                </span>
                <span className="flex items-center gap-2 text-xs font-medium text-ink-primary">
                  <span className="material-symbols-outlined text-[16px] text-positive">verified</span>
                  Asistente IA Interactivo
                </span>
                <span className="flex items-center gap-2 text-xs font-medium text-ink-primary">
                  <span className="material-symbols-outlined text-[16px] text-positive">verified</span>
                  Alertas y Stress Test
                </span>
              </div>
            </div>

            <div className="shrink-0 w-full xl:w-auto mt-2 xl:mt-0">
              <Link href="/signup" className="btn-primary w-full xl:w-auto px-10 h-[48px] flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all hover:scale-105 text-[15px]">
                Desbloquear Premium Gratis
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
          </div>
        </div>

        <section className="card p-6 overflow-visible shadow-sm">
          <h2 className="mb-4 label-caps border-b border-divider pb-3">Añadir activos</h2>

          <div className="flex flex-col sm:flex-row gap-4 items-start relative z-10">
            <div className="flex-1 w-full max-w-xl">
              <SearchBar
                onSelectAsset={(t, n) => {
                  if (!simHoldings.find(h => h.ticker === t)) setSimHoldings(prev => [...prev, { ticker: t, name: n, weight: "20" }])
                }}
              />
              <p className="mt-2 text-xs opacity-60 text-on-surface-variant">Busca por nombre de empresa o ticker (Ej: Nvidia, Apple) e inyecta progreso.</p>
            </div>

            <button
              onClick={analyzeSimulation}
              disabled={simHoldings.length === 0 || simLoading || Math.abs(100 - simHoldings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0)) > 0.1}
              className="btn-primary w-full sm:w-auto h-[42px] px-8 shrink-0 flex items-center justify-center gap-2"
            >
              {simLoading ? <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span> : <span className="material-symbols-outlined text-[18px]">query_stats</span>}
              {simLoading ? "Analizando..." : "Analizar cartera"}
            </button>
          </div>

          {simHoldings.length > 0 && (
            <div className="mt-6 flex flex-col gap-3 relative z-0 p-4 rounded-xl bg-surface-container/60 border border-divider/50">
              <span className="label-caps opacity-60">Activos en simulación</span>
              {simHoldings.map((h) => (
                <div key={h.ticker} className="flex items-center justify-between rounded-md bg-paper-base border border-divider/50 px-4 py-2 text-sm">
                  <div className="flex flex-col">
                    <span className="data-value-sm font-medium text-ink-primary">{h.ticker}</span>
                    {h.name && <span className="text-xs text-on-surface-variant truncate max-w-[200px]">{h.name}</span>}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center">
                      <input
                        type="number"
                        className="input w-24 h-[36px] text-right font-medium mr-2 focus:ring-1 focus:ring-accent-terra"
                        value={h.weight}
                        onChange={(e) => updateSimWeight(h.ticker, e.target.value)}
                      />
                      <span className="text-on-surface-variant font-medium text-xs">%</span>
                    </div>
                    <button onClick={() => setSimHoldings((p) => p.filter((x) => x.ticker !== h.ticker))} className="text-error opacity-60 hover:opacity-100 flex items-center p-1.5 rounded hover:bg-error/10 transition-colors">
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {simHoldings.length > 0 && Math.abs(100 - simHoldings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0)) > 0.1 && (
            <div className="mt-4 flex justify-end">
              <p className="text-xs text-signal-error font-medium bg-error/10 px-3 py-1.5 rounded inline-block shadow-sm">
                ⚠️ La suma de pesos debe ser exactamente 100% (Actual: {simHoldings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0)}%)
              </p>
            </div>
          )}

        </section>

        {simError && <div className="rounded border border-error/40 bg-negative-subtle px-4 py-3 text-error text-sm">{simError}</div>}

        {simResult && (
          <section className="card p-5">
            <h2 className="mb-4 label-caps">Métricas de cartera</h2>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-5">
              <MetricItem label="Sharpe Ratio" value={simResult.sharpe_ratio?.toFixed(2) ?? "—"} />
              <MetricItem label={m("sortino_label")} value={simResult.sortino_ratio?.toFixed(2) ?? "—"} />
              <MetricItem label={m("var_label")} value={fmtPct(simResult.var_95)} />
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
      <header className="flex items-start md:items-center justify-between flex-col md:flex-row gap-4">
        <div className="flex items-baseline gap-2 flex-wrap">
          <h1 className="font-headline-md text-headline-md text-ink-primary">{t("portfolio_title")}</h1>
          <span className="text-on-surface-variant font-body-md text-body-md">{t("portfolio_subtitle")}</span>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => setShowCreateForm(true)} className="btn-primary shadow-sm shrink-0">
            <span className="material-symbols-outlined text-[18px] mr-1">add</span>
            {p("new_portfolio")}
          </button>
        </div>
      </header>

      {/* Create form */}
      {showCreateForm && (
        <div className="card p-5 space-y-4">
          <div>
            <h3 className="label-caps">Crear cartera</h3>
            <p className="text-on-surface-variant text-sm mt-1">
              Una cartera agrupa tus posiciones reales (acciones, ETFs y cripto) para seguir su valor, ganancia y riesgo.
            </p>
          </div>
          <div>
            <label className="label-caps block mb-1.5" htmlFor="new-portfolio-name">Nombre</label>
            <input id="new-portfolio-name" type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nombre de la cartera" className="input" autoFocus />
            <p className="text-on-surface-variant text-xs mt-1">Un nombre descriptivo, por ejemplo &quot;Largo plazo&quot; o &quot;Tecnología&quot;.</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <div>
              <label className="label-caps block mb-1.5" htmlFor="new-portfolio-currency">Divisa</label>
              <select id="new-portfolio-currency" value={newCurrency} onChange={(e) => setNewCurrency(e.target.value)} className="input w-28">
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
                <option value="GBP">GBP</option>
              </select>
              <p className="text-on-surface-variant text-xs mt-1">Divisa de referencia de la cartera.</p>
            </div>
            <div className="flex-1 min-w-48">
              <label className="label-caps block mb-1.5" htmlFor="new-portfolio-benchmark">Benchmark</label>
              <select id="new-portfolio-benchmark" value={newBenchmark} onChange={(e) => setNewBenchmark(e.target.value)} className="input w-full">
                {BENCHMARKS.map((b) => (
                  <option key={b.value} value={b.value}>{b.label}</option>
                ))}
              </select>
              <p className="text-on-surface-variant text-xs mt-1">
                Índice de referencia contra el que se compara el rendimiento de tu cartera en el gráfico de evolución.
              </p>
            </div>
          </div>
          {createError && <p className="text-error text-sm">{createError}</p>}
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={!newName.trim()} className="btn-primary">{p("create")}</button>
            <button onClick={() => { setShowCreateForm(false); setCreateError(null) }} className="btn-secondary">{p("cancel")}</button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loadingPortfolios && portfolios.length === 0 && !showCreateForm && (
        <div className="card p-8 text-center space-y-4">
          <span className="material-symbols-outlined text-accent-terra text-[48px]">pie_chart</span>
          <p className="font-body-md text-body-md text-on-surface-variant">{p("no_portfolios")}</p>
          <button onClick={() => setShowCreateForm(true)} className="btn-primary mx-auto">{p("create_first")}</button>
        </div>
      )}

      {/* Portfolio selector */}
      {portfolios.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          {portfolios.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className={`px-4 py-2 rounded transition-colors ${selectedId === p.id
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
                <div className="flex items-center gap-2 flex-1 flex-wrap">
                  <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="input flex-1" aria-label="Nombre de la cartera" />
                  <select value={editCurrency} onChange={(e) => setEditCurrency(e.target.value)} className="input w-24" aria-label="Divisa de la cartera">
                    <option value="EUR">EUR</option>
                    <option value="USD">USD</option>
                    <option value="GBP">GBP</option>
                  </select>
                  <select value={editBenchmark} onChange={(e) => setEditBenchmark(e.target.value)} className="input w-44" aria-label="Benchmark de la cartera">
                    {BENCHMARKS.map((b) => (
                      <option key={b.value} value={b.value}>{b.label}</option>
                    ))}
                  </select>
                  <button onClick={handleUpdatePortfolio} className="btn-primary text-sm">{p("save")}</button>
                  <button onClick={() => setEditingPortfolio(false)} className="btn-secondary text-sm">{p("cancel")}</button>
                </div>
              ) : (
                <>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-headline-md text-headline-md text-ink-primary" style={{ fontSize: "20px" }}>{selected.name}</h2>
                      {selected.is_default && <span className="label-caps text-accent-terra">Principal</span>}
                    </div>
                    <p className="text-on-surface-variant text-sm mt-1">
                      {selected.asset_count} activos · {selected.currency} {selected.benchmark ? `· comparada con ${selected.benchmark}` : ""}
                    </p>
                    {!selected.is_default && (
                      <button
                        onClick={handleSetDefault}
                        title="La cartera principal es la que se analiza en el resumen del dashboard"
                        className="text-accent-terra text-xs hover:underline mt-1"
                      >
                        Marcar como principal
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button aria-label="Editar cartera" onClick={() => { setEditingPortfolio(true); setEditName(selected.name); setEditCurrency(selected.currency); setEditBenchmark(selected.benchmark || "SPY") }} className="text-on-surface-variant hover:text-ink-primary">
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
          <div className="border-b border-divider pb-2">
            <div className="flex gap-4">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`label-caps pb-2 border-b-2 transition-colors ${activeTab === tab.key
                    ? "text-ink-primary border-accent-terra font-bold"
                    : "text-on-surface-variant border-transparent hover:text-ink-primary"
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <p className="text-on-surface-variant text-xs mt-2">
              {TABS.find((t) => t.key === activeTab)?.hint}
            </p>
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
                          <th className="label-caps px-4 py-3 text-left">Activo</th>
                          <th className="label-caps px-4 py-3 text-left">Tipo</th>
                          <th className="label-caps px-4 py-2.5 text-right">Cantidad</th>
                          <th className="label-caps px-4 py-2.5 text-right">Precio actual</th>
                          <th className="label-caps px-4 py-2.5 text-right">Ganancia</th>
                          <th className="label-caps px-4 py-2.5 text-center">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-divider">
                        {assets.map((a) => (
                          <tr key={a.id} className="transition-colors hover:bg-surface-container">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <AssetLogo ticker={a.symbol} size={28} />
                                <div className="flex flex-col">
                                  <span className="data-value-sm leading-tight">{a.symbol}</span>
                                  <span className="text-xs text-on-surface-variant truncate max-w-[120px]">{a.name}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3"><span className="label-caps">{a.asset_type}</span></td>
                            <td className="px-4 py-2.5 text-right">
                              {editingAssetId === a.id ? (
                                <input type="number" value={editAssetQty} onChange={(e) => setEditAssetQty(e.target.value)} className="input w-20 text-right" />
                              ) : (
                                <span className="data-value-sm">{a.quantity}</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right data-value-sm">
                              {a.current_price != null ? formatCurrency(a.current_price, 2) : "—"}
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

              {assets.length > 0 && (
                <PerformanceChart assets={assets} benchmark={selected.benchmark} />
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
          existingSymbols={assets.map((a) => a.symbol)}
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
