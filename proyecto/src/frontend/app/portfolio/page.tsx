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
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, ReferenceLine, PieChart, Pie, Cell } from "recharts"
import { useCurrency } from "@/components/providers/CurrencyProvider"
import { useNumberLocale, formatNumber } from "@/lib/number-locale"
import AssetLogo from "@/components/ui/AssetLogo"

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316"]

type TabKey = "holdings" | "risk" | "stress" | "rebalance"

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
  const numberLocale = useNumberLocale()
  const searchParams = useSearchParams()
  const requestedId = searchParams.get("id")
  const t = useTranslations("headers")
  const p = useTranslations("portfolio_empty")
  const m = useTranslations("metrics")
  const w = useTranslations("portfolio.workspace")

  const g = useTranslations("portfolio.guest")
  const sf = useTranslations("portfolio.sim_form")
  const c = useTranslations("portfolio.create_form")

  const TABS: Array<{ key: TabKey; label: string; hint: string }> = useMemo(() => [
    { key: "holdings", label: w("tab_holdings"), hint: w("tab_holdings_hint") },
    { key: "risk", label: w("tab_risk"), hint: w("tab_risk_hint") },
    { key: "stress", label: w("tab_stress"), hint: w("tab_stress_hint") },
    { key: "rebalance", label: w("tab_rebalance"), hint: w("tab_rebalance_hint") },
  ], [w])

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
  const [editAssetPrice, setEditAssetPrice] = useState("")
  const [assetError, setAssetError] = useState<string | null>(null)

  // ── Delete confirmation ───────────────────────
  const [confirmDelete, setConfirmDelete] = useState<"portfolio" | "asset" | null>(null)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)

  // ── Simulation mode state ─────────────────────
  const [simHoldings, setSimHoldings] = useState<{ ticker: string; name?: string; weight: string; price?: number | null; change_pct?: number | null; type?: string; currency?: string | null }[]>([])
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
    setAssetError(null)
    try {
      await api.updateAsset(selectedId, assetId, {
        quantity: parseFloat(editAssetQty),
        avg_buy_price: editAssetPrice ? parseFloat(editAssetPrice) : undefined,
      })
      // El PUT no recalcula cotización/ganancia (evita gastar cuota en cada
      // edición) — recargamos la lista completa para que current_price y
      // gain_pct se recalculen juntos y consistentes en vez de dejar un
      // valor local desincronizado (bug reportado 2026-07-12: ganancia
      // incorrecta tras editar el precio medio).
      await loadAssets(selectedId)
      setEditingAssetId(null)
    } catch (e) {
      // Antes se tragaba en silencio: un fallo del PUT (p.ej. sesión
      // expirada o activo no encontrado) dejaba la fila en edición sin
      // ninguna pista de por qué no se actualizaba (bug reportado
      // 2026-07-12: "guardo y no se actualiza ni cambiando de cartera").
      setAssetError(e instanceof Error ? e.message : "Error al guardar el activo")
    }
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
                {g("badge")}
              </span>
              <h2 className="text-2xl font-headline-md text-ink-primary tracking-tight">
                {g("title")}
              </h2>
              <p className="text-sm text-on-surface-variant leading-relaxed max-w-2xl">
                {g("desc_1")}<strong className="text-ink-primary font-medium">{g("desc_highlight")}</strong>{g("desc_2")}
              </p>

              <div className="flex flex-wrap gap-x-6 gap-y-3 mt-4">
                <span className="flex items-center gap-2 text-xs font-medium text-ink-primary">
                  <span className="material-symbols-outlined text-[16px] text-positive">verified</span>
                  {g("feat_1")}
                </span>
                <span className="flex items-center gap-2 text-xs font-medium text-ink-primary">
                  <span className="material-symbols-outlined text-[16px] text-positive">verified</span>
                  {g("feat_2")}
                </span>
                <span className="flex items-center gap-2 text-xs font-medium text-ink-primary">
                  <span className="material-symbols-outlined text-[16px] text-positive">verified</span>
                  {g("feat_3")}
                </span>
              </div>
            </div>

            <div className="shrink-0 w-full xl:w-auto mt-2 xl:mt-0">
              <Link href="/signup" className="btn-primary w-full xl:w-auto px-10 h-[48px] flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all hover:scale-105 text-[15px]">
                {g("btn_unlock")}
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
          </div>
        </div>

        <section className="card p-6 overflow-visible shadow-sm">
          <h2 className="mb-4 label-caps border-b border-divider pb-3">{sf("add_assets")}</h2>

          <div className="flex flex-col sm:flex-row gap-4 items-start relative z-10">
            <div className="flex-1 w-full max-w-xl">
              <SearchBar
                onSelectAsset={(t, n, asset) => {
                  if (!simHoldings.find(h => h.ticker === t)) setSimHoldings(prev => [...prev, { ticker: t, name: n, weight: "20", price: asset?.price, change_pct: asset?.change_pct, type: asset?.type, currency: asset?.currency }])
                }}
              />
              <p className="mt-2 text-xs opacity-60 text-on-surface-variant">{sf("search_hint")}</p>
            </div>

            <button
              onClick={analyzeSimulation}
              disabled={simHoldings.length === 0 || simLoading || Math.abs(100 - simHoldings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0)) > 0.1}
              className="btn-primary w-full sm:w-auto h-[42px] px-8 shrink-0 flex items-center justify-center gap-2"
            >
              {simLoading ? <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span> : <span className="material-symbols-outlined text-[18px]">query_stats</span>}
              {simLoading ? sf("btn_analyzing") : sf("btn_analyze")}
            </button>
          </div>

          {simHoldings.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 flex flex-col gap-3 relative z-0 p-4 rounded-xl bg-surface-container/60 border border-divider/50">
                <span className="label-caps opacity-60 flex items-center justify-between">
                  {sf("assets_in_sim")}
                  <span className="text-[10px] font-bold text-ink-primary">
                    {formatNumber(simHoldings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0), numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
                  </span>
                </span>
                {simHoldings.map((h) => (
                  <div key={h.ticker} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md bg-paper-base border border-divider/50 px-4 py-3 text-sm transition-colors hover:border-outline-variant">
                    <div className="min-w-0 flex-1 flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                      <div className="w-16 md:w-20 shrink-0">
                        <span className="data-value-sm font-bold text-ink-primary tabular-nums block truncate">{h.ticker}</span>
                        {h.type && <span className="label-caps opacity-60 text-[10px] block truncate">{h.type}</span>}
                      </div>
                      <div className="flex-1 min-w-0 pr-2">
                        {h.name && <span className="text-[12px] font-medium text-on-surface-variant truncate block">{h.name}</span>}
                      </div>
                      {h.price != null && (
                        <div className="text-left md:text-right shrink-0">
                          <div className="data-value-sm tabular-nums text-ink-primary">{formatCurrency(h.price, 2)}</div>
                          <div className={`text-[11px] font-medium tabular-nums ${h.change_pct != null && h.change_pct >= 0 ? "text-positive" : "text-accent-terra"}`}>
                            {h.change_pct != null ? `${h.change_pct >= 0 ? "+" : ""}${formatNumber(h.change_pct, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%` : ""}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0 sm:ml-auto">
                      <div className="flex items-center bg-surface-container-high rounded-md p-0.5">
                        <input
                          type="number"
                          className="input w-[64px] h-[34px] text-right font-medium px-2 border-transparent bg-transparent"
                          value={h.weight}
                          onChange={(e) => updateSimWeight(h.ticker, e.target.value)}
                        />
                        <span className="text-on-surface-variant font-bold text-xs px-2 opacity-70">%</span>
                      </div>
                      <button onClick={() => setSimHoldings((p) => p.filter((x) => x.ticker !== h.ticker))} className="text-error opacity-60 hover:opacity-100 flex items-center p-1.5 rounded-md hover:bg-error/10 transition-colors">
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Gráfico Angular de Composición */}
              <div className="flex flex-col items-center justify-center p-4 rounded-xl border border-divider/50 relative bg-paper-base shadow-sm">
                <h3 className="label-caps self-start mb-2 opacity-60">Composición</h3>
                <div className="w-full h-48 md:h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={simHoldings.map(h => ({
                          name: h.name ? `${h.ticker} - ${h.name}` : h.ticker,
                          value: parseFloat(h.weight) || 0
                        }))}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={85}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                      >
                        {simHoldings.map((_, i) => (
                          <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        contentStyle={{ borderRadius: '6px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '13px' }}
                        formatter={(value: number) => [`${formatNumber(value, numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`, "Peso"]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2">
                  {simHoldings.map((h, i) => (
                    <div key={h.ticker} className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                      <span className="text-[11px] text-on-surface-variant max-w-[120px] truncate">
                        <strong className="text-ink-primary font-medium">{h.ticker}</strong> {h.name && `- ${h.name}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {simHoldings.length > 0 && Math.abs(100 - simHoldings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0)) > 0.1 && (
            <div className="mt-4 flex justify-end">
              <p className="text-xs text-signal-error font-medium bg-error/10 px-3 py-1.5 rounded inline-block shadow-sm">
                {sf("weight_warning", { sum: formatNumber(simHoldings.reduce((acc, h) => acc + parseFloat(h.weight || "0"), 0), numberLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })}
              </p>
            </div>
          )}

        </section>

        {simError && <div className="rounded border border-error/40 bg-negative-subtle px-4 py-3 text-error text-sm">{simError}</div>}

        {simResult && (
          <section className="card p-5">
            <h2 className="mb-4 label-caps">{sf("metrics_title")}</h2>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-5">
              <MetricItem label="Sharpe Ratio" value={simResult.sharpe_ratio != null ? formatNumber(simResult.sharpe_ratio, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"} />
              <MetricItem label={m("sortino_label")} value={simResult.sortino_ratio != null ? formatNumber(simResult.sortino_ratio, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"} />
              <MetricItem label={m("var_label")} value={simResult.var_95 != null ? `${formatNumber(simResult.var_95 * 100, numberLocale, { maximumFractionDigits: 2 })}%` : "—"} />
              <MetricItem label="Volatilidad" value={simResult.annualized_volatility != null ? `${formatNumber(simResult.annualized_volatility * 100, numberLocale, { maximumFractionDigits: 1 })}%` : "—"} />
              <MetricItem label="Máx. Drawdown" value={simResult.max_drawdown != null ? `${formatNumber(simResult.max_drawdown * 100, numberLocale, { maximumFractionDigits: 1 })}%` : "—"} />
              <MetricItem label="Retorno total" value={simResult.total_return != null ? `${formatNumber(simResult.total_return * 100, numberLocale, { maximumFractionDigits: 1 })}%` : "—"} />
              <MetricItem label="HHI" value={simResult.hhi != null ? formatNumber(simResult.hhi, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"} />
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
            <h3 className="label-caps">{c("title")}</h3>
            <p className="text-on-surface-variant text-sm mt-1">
              {c("subtitle")}
            </p>
          </div>
          <div>
            <label className="label-caps block mb-1.5" htmlFor="new-portfolio-name">{c("lbl_name")}</label>
            <input id="new-portfolio-name" type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={c("lbl_name")} className="input" autoFocus />
            <p className="text-on-surface-variant text-xs mt-1">{c("hint_name")}</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <div>
              <label className="label-caps block mb-1.5" htmlFor="new-portfolio-currency">{c("lbl_currency")}</label>
              <select id="new-portfolio-currency" value={newCurrency} onChange={(e) => setNewCurrency(e.target.value)} className="input w-28">
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
                <option value="GBP">GBP</option>
              </select>
              <p className="text-on-surface-variant text-xs mt-1">{c("hint_currency")}</p>
            </div>
            <div className="flex-1 min-w-48">
              <label className="label-caps block mb-1.5" htmlFor="new-portfolio-benchmark">{c("lbl_benchmark")}</label>
              <select id="new-portfolio-benchmark" value={newBenchmark} onChange={(e) => setNewBenchmark(e.target.value)} className="input w-full">
                {BENCHMARKS.map((b) => (
                  <option key={b.value} value={b.value}>{b.label}</option>
                ))}
              </select>
              <p className="text-on-surface-variant text-xs mt-1">
                {c("hint_benchmark")}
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
                      {selected.is_default && <span className="label-caps text-accent-terra">{w("badge_principal")}</span>}
                    </div>
                    <p className="text-on-surface-variant text-sm mt-1">
                      {selected.asset_count} {w("meta_assets")} · {selected.currency} {selected.benchmark ? `· ${w("meta_compared")} ${selected.benchmark}` : ""}
                    </p>
                    {!selected.is_default && (
                      <button
                        onClick={handleSetDefault}
                        title={w("mark_default_hint")}
                        className="text-accent-terra text-xs hover:underline mt-1"
                      >
                        {w("mark_default")}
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
                  {w("btn_add_asset")}
                </button>
              </div>

              {assetError && (
                <div className="rounded border border-error/40 bg-negative-subtle px-4 py-3 text-error text-sm">
                  {assetError}
                </div>
              )}

              {assets.length === 0 ? (
                <div className="card p-8 text-center">
                  <p className="text-on-surface-variant font-body-md">{w("empty_message")}</p>
                  <button onClick={() => setAddModalOpen(true)} className="btn-primary mt-4">{w("empty_btn")}</button>
                </div>
              ) : (
                <div className="card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-paper-base">
                          <th className="label-caps px-4 py-3 text-left">{w("th_asset")}</th>
                          <th className="label-caps px-4 py-3 text-left">{w("th_type")}</th>
                          <th className="label-caps px-4 py-2.5 text-right">{w("th_qty")}</th>
                          <th className="label-caps px-4 py-2.5 text-right">{w("th_price")}</th>
                          <th className="label-caps px-4 py-2.5 text-right">{w("th_gain")}</th>
                          <th className="label-caps px-4 py-2.5 text-center">{w("th_actions")}</th>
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
                                <div className="grid grid-cols-[auto_auto_auto] gap-x-2 gap-y-2 items-center justify-end">
                                  <span className="text-[10px] uppercase tracking-wide text-on-surface-variant text-right">
                                    {w("edit_qty_label")}
                                  </span>
                                  <PriceInput
                                    value={editAssetQty}
                                    onChange={(v) => setEditAssetQty(v)}
                                    locale={numberLocale}
                                    w="w-24"
                                  />
                                  <span className="w-8"></span>

                                  <span className="text-[10px] uppercase tracking-wide text-accent-terra font-semibold text-right flex items-center justify-end">
                                    {w("edit_price_label")}
                                  </span>
                                  <PriceInput
                                    value={editAssetPrice}
                                    onChange={(v) => setEditAssetPrice(v)}
                                    locale={numberLocale}
                                    w="w-24"
                                  />
                                  <span className="text-[10px] font-medium text-on-surface-variant w-8 text-left">{a.currency}</span>
                                </div>
                              ) : (
                                <span className="data-value-sm">{formatNumber(a.quantity, numberLocale, { maximumFractionDigits: 6 })}</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right data-value-sm">
                              {a.current_price != null ? formatCurrency(a.current_price, 2) : "—"}
                            </td>
                            <td className={`px-4 py-2.5 text-right data-value-sm ${a.gain_pct != null && a.gain_pct >= 0 ? "text-positive" : "text-accent-terra"}`}>
                              {a.gain_pct != null ? fmtPct(a.gain_pct) : "—"}
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                {editingAssetId === a.id ? (
                                  <>
                                    <button onClick={() => handleUpdateAsset(a.id)} className="text-xs text-positive hover:underline">{w("btn_save")}</button>
                                    <button onClick={() => { setEditingAssetId(null); setAssetError(null) }} className="text-xs text-on-surface-variant hover:underline ml-2">{w("btn_cancel")}</button>
                                  </>
                                ) : (
                                  <>
                                    <button aria-label="Editar" onClick={() => { setEditingAssetId(a.id); setEditAssetQty(String(a.quantity)); setEditAssetPrice(a.avg_buy_price != null ? String(a.avg_buy_price) : ""); setAssetError(null) }} className="text-on-surface-variant hover:text-ink-primary">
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

              {assets.length > 0 && (
                <div className="card p-5">
                  <h3 className="mb-3 label-caps">{w("holdings_why_title")}</h3>
                  <div className="space-y-3 text-sm leading-relaxed text-on-surface-variant">
                    <div>
                      <h4 className="mb-1 font-semibold text-ink-primary">{w("holdings_why_assets_title")}</h4>
                      <p>{w("holdings_why_assets_p1")}</p>
                      <p className="mt-2">{w("holdings_why_assets_p2")}</p>
                      <ul className="mt-2 list-inside list-disc space-y-1.5">
                        <li><strong className="text-ink-primary">{w("holdings_why_assets_item1_title")}:</strong> {w("holdings_why_assets_item1_body")}</li>
                        <li><strong className="text-ink-primary">{w("holdings_why_assets_item2_title")}:</strong> {w("holdings_why_assets_item2_body")}</li>
                        <li><strong className="text-ink-primary">{w("holdings_why_assets_item3_title")}:</strong> {w("holdings_why_assets_item3_body")}</li>
                      </ul>
                    </div>

                    <div>
                      <h4 className="mb-1 font-semibold text-ink-primary">{w("holdings_why_perf_title")}</h4>
                      <p>{w("holdings_why_perf_p1")}</p>
                      <p className="mt-2">{w("holdings_why_perf_p2")}</p>
                      <p className="mt-2">{w("holdings_why_perf_intro")}</p>
                      <ul className="mt-2 list-inside list-disc space-y-1.5">
                        <li><strong className="text-ink-primary">{w("holdings_why_perf_item1_title")}:</strong> {w("holdings_why_perf_item1_body")}</li>
                        <li><strong className="text-ink-primary">{w("holdings_why_perf_item2_title")}:</strong> {w("holdings_why_perf_item2_body")}</li>
                        <li><strong className="text-ink-primary">{w("holdings_why_perf_item3_title")}:</strong> {w("holdings_why_perf_item3_body")}</li>
                      </ul>
                    </div>

                    <p>{w("holdings_why_summary")}</p>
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
              {confirmDelete === "portfolio" ? w("delete_portfolio_title") : w("delete_asset_title")}
            </h3>
            <p className="text-on-surface-variant text-sm">{w("delete_warning")}</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setConfirmDelete(null); setDeleteTargetId(null) }} className="btn-secondary">{w("btn_cancel")}</button>
              <button
                onClick={confirmDelete === "portfolio" ? handleDeletePortfolio : handleDeleteAsset}
                className="btn-primary bg-error"
              >
                {w("modal_confirm")}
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

function PriceInput({ value, onChange, locale, w }: { value: string; onChange: (v: string) => void; locale: string; w: string }) {
  const [focused, setFocused] = useState(false);
  const parsed = parseFloat(value);
  const display = focused || isNaN(parsed) ? value : formatNumber(parsed, locale, { maximumFractionDigits: 6 });

  return (
    <input
      type={focused ? "number" : "text"}
      value={display}
      onChange={(e) => onChange(e.target.value)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      min="0"
      step="any"
      className={`input ${w} text-right`}
    />
  )
}
