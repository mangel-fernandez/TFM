import { supabase } from "./supabase"

export interface AssetResult {
  ticker: string
  name: string
  type: string
  price: number | null
  currency: string | null
  change_pct: number | null
}

export interface SearchResponse {
  query: string
  results: AssetResult[]
}

export interface AssetDetail {
  ticker: string
  name: string
  type: string
  sector: string | null
  industry: string | null
  market_cap: number | null
  pe_ratio: number | null
  volume: number | null
  week_52_low: number | null
  week_52_high: number | null
  price: number | null
  currency: string | null
  change_pct: number | null
  news?: AssetNews[]
}

export interface AssetNews {
  title: string
  publisher: string
  link: string
  published_date: string
}

export interface HistoryPoint {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface HoldingResult {
  ticker: string
  name: string
  weight: number
  contribution_risk: number | null
  contribution_return: number | null
}

export interface NewsArticleOut {
  url: string
  ticker: string
  title: string
  publisher: string | null
  published_at: string | null
  score: number | null
}

export interface NewsSearchResponse {
  query: string
  results: NewsArticleOut[]
}

export interface NewsRecentResponse {
  results: NewsArticleOut[]
}

export interface FetchResponse {
  fetched: number
}

export interface ChatMessage {
  role: string
  content: string
}

export interface ChatResponse {
  reply: string
}

export interface CompareResult {
  ticker: string
  detail: AssetDetail | null
  history: HistoryPoint[]
}

export interface CompareResponse {
  results: CompareResult[]
  not_found: string[]
}

export interface SectorExposure {
  sector: string
  exposure_pct: number
}

export interface CorrelationPair {
  asset_1: string
  asset_2: string
  correlation: number
}

export interface RiskResponse {
  hhi: number
  top_holding_pct: number
  top3_pct: number
  num_sectors: number
  sector_exposure: SectorExposure[]
  correlation_matrix: CorrelationPair[]
  summary: string
}

export interface PortfolioResponse {
  sharpe_ratio: number | null
  annualized_volatility: number | null
  max_drawdown: number | null
  total_return: number | null
  annualized_return: number | null
  top_holding_pct: number | null
  top3_pct: number | null
  hhi: number | null
  // F-043: rf usada por el Sharpe, Sortino y VaR 95% (opcionales)
  risk_free_rate?: number | null
  sortino_ratio?: number | null
  var_95?: number | null
  holdings: HoldingResult[]
}

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"

const RETRY_MAX = 3
const RETRY_DELAY = 2000

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function fetchApi<T>(path: string, init?: RequestInit, retries = RETRY_MAX): Promise<T> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      // Interceptor JWT (R-006): releer sesión antes de CADA intento — no cachear.
      const { data: { session } } = await supabase.auth.getSession()
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(init?.headers as Record<string, string> | undefined),
      }
      if (session?.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`
      }

      const res = await fetch(`${API_BASE}${path}`, {
        ...init,
        headers,
        signal: init?.signal,
      })
      if (res.status === 401) {
        const err = await res.json().catch(() => ({ detail: res.statusText }))
        await supabase.auth.signOut({ scope: "local" }).catch(() => {})
        throw new Error(err.detail || "Sesión expirada, vuelve a iniciar sesión")
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }))
        throw new Error(err.detail || `API error: ${res.status}`)
      }
      // 204 No Content (ej. DELETE /alerts/{id}) no tiene cuerpo — res.json()
      // lanzaría "Unexpected end of JSON input" aunque la petición fue OK.
      if (res.status === 204) return undefined as T
      return res.json()
    } catch (e) {
      const isNetwork = e instanceof TypeError
      if (attempt < retries && isNetwork) {
        await sleep(RETRY_DELAY * (attempt + 1))
        continue
      }
      if (isNetwork) {
        throw new Error("El servidor está iniciando, inténtalo de nuevo en unos segundos")
      }
      throw e
    }
  }
  throw new Error("Error de conexión con el servidor")
}

export interface MarketIndex {
  ticker: string
  label: string
  price: number | null
  change_pct: number
  currency: string
  closes: number[]
}

export interface MarketOverviewResponse {
  indices: MarketIndex[]
  crypto?: MarketIndex[]
}

export interface WatchlistItem {
  ticker: string
  added_at: string
}

export interface WatchlistResponse {
  items: WatchlistItem[]
}

export interface PortfolioOut {
  id: string
  name: string
  description: string | null
  currency: string
  benchmark: string | null
  is_default: boolean
  asset_count: number
  created_at: string
  updated_at: string
}

export interface PortfolioAssetOut {
  id: string
  symbol: string
  asset_type: string
  name: string | null
  quantity: number
  avg_buy_price: number | null
  currency: string
  notes: string | null
  current_price: number | null
  gain_pct: number | null
}

export interface AlertOut {
  id: string
  symbol: string
  alert_type: string
  threshold: number
  is_active: boolean
  triggered_at: string | null
  created_at: string
}

export interface AlertCreateInput {
  symbol: string
  alert_type: string
  threshold: number
}

export const api = {
  health: () => fetchApi<{ status: string }>("/health"),
  marketOverview: () => fetchApi<MarketOverviewResponse>("/market/overview"),
  searchAssets: (q: string) => fetchApi<SearchResponse>(`/assets/search?q=${encodeURIComponent(q)}`),
  batchAssets: (tickers: string[]) =>
    fetchApi<AssetDetail[]>(`/assets/batch?tickers=${tickers.map(encodeURIComponent).join(",")}`),
  assetDetail: (ticker: string) => fetchApi<AssetDetail>(`/assets/${encodeURIComponent(ticker)}`),
  assetHistory: (ticker: string, period = "1y") =>
    fetchApi<HistoryPoint[]>(`/assets/${encodeURIComponent(ticker)}/history?period=${period}`),
  analyzePortfolio: (holdings: { ticker: string; weight: number }[]) =>
    fetchApi<PortfolioResponse>("/portfolio/analyze", {
      method: "POST",
      body: JSON.stringify({ holdings }),
    }),
  fetchNews: (tickers: string[]) =>
    fetchApi<FetchResponse>("/news/fetch", {
      method: "POST",
      body: JSON.stringify({ tickers }),
    }),
  searchNews: (q: string) => fetchApi<NewsSearchResponse>(`/news/search?q=${encodeURIComponent(q)}`),
  recentNews: (limit = 20) => fetchApi<NewsRecentResponse>(`/news/recent?limit=${limit}`),
  chatSend: (message: string, history: ChatMessage[]) =>
    fetchApi<ChatResponse>("/chat", {
      method: "POST",
      body: JSON.stringify({ message, history }),
    }),
  chatModels: () => fetchApi<ChatModelsResponse>("/chat/models"),
  compareAssets: (tickers: string[], period = "1y") =>
    fetchApi<CompareResponse>(`/compare?tickers=${tickers.map(encodeURIComponent).join(",")}&period=${period}`),
  riskAnalyze: (holdings: { ticker: string; weight: number }[]) =>
    fetchApi<RiskResponse>("/risk/analyze", {
      method: "POST",
      body: JSON.stringify({ holdings }),
    }),
  // ── Helpers F-012 R-007/R-008 (perfil, preferencias, GDPR) ──────────────
  // Los endpoints /user/* se sirven bajo /api/v1/user/... — misma base que el
  // resto de la API v1. Usamos `fetchUserApi`, un mini-wrapper con interceptor
  // JWT que NO comparte la lógica de reintentos de `fetchApi` (R-006).
  userMe: () => fetchUserApi<UserMeResponse>("/user/me"),
  updateProfile: (data: UserProfileUpdate) =>
    fetchUserApi<UserProfileOut>("/user/profile", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  updatePreferences: (data: UserPreferencesUpdate) =>
    fetchUserApi<UserPreferencesOut>("/user/preferences", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  exportUserData: () => fetchUserRaw("/user/export"),
  deleteAccount: () =>
    fetchUserApi<void>("/user/account", { method: "DELETE" }),
  getWatchlist: () => fetchUserApi<WatchlistResponse>("/user/watchlist"),
  addToWatchlist: (ticker: string) =>
    fetchUserApi<WatchlistItem>("/user/watchlist", {
      method: "POST",
      body: JSON.stringify({ ticker }),
    }),
  removeFromWatchlist: (ticker: string) =>
    fetchUserApi<void>(`/user/watchlist/${encodeURIComponent(ticker)}`, {
      method: "DELETE",
    }),
  listAlerts: () => fetchApi<AlertOut[]>("/alerts"),
  createAlert: (data: AlertCreateInput) =>
    fetchApi<AlertOut>("/alerts", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteAlert: (id: string) =>
    fetchApi<void>(`/alerts/${encodeURIComponent(id)}`, { method: "DELETE" }),
  listPortfolios: () => fetchUserApi<PortfolioOut[]>("/portfolios"),
  getPortfolioAssets: (id: string) =>
    fetchUserApi<PortfolioAssetOut[]>(`/portfolios/${encodeURIComponent(id)}/assets`),
  // ── F-022 R-001: Portfolio CRUD ─────────────────────────────────────────────
  createPortfolio: (data: PortfolioCreateInput) =>
    fetchUserApi<PortfolioOut>("/portfolios", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updatePortfolio: (id: string, data: PortfolioUpdateInput) =>
    fetchUserApi<PortfolioOut>(`/portfolios/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deletePortfolio: (id: string) =>
    fetchUserApi<void>(`/portfolios/${encodeURIComponent(id)}`, { method: "DELETE" }),
  addAsset: (portfolioId: string, data: AssetCreateInput) =>
    fetchUserApi<PortfolioAssetOut>(`/portfolios/${encodeURIComponent(portfolioId)}/assets`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateAsset: (portfolioId: string, assetId: string, data: AssetUpdateInput) =>
    fetchUserApi<PortfolioAssetOut>(`/portfolios/${encodeURIComponent(portfolioId)}/assets/${encodeURIComponent(assetId)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteAsset: (portfolioId: string, assetId: string) =>
    fetchUserApi<void>(`/portfolios/${encodeURIComponent(portfolioId)}/assets/${encodeURIComponent(assetId)}`, {
      method: "DELETE",
    }),
  getStressTestHistory: (portfolioId: string) =>
    fetchUserApi<StressHistoryOut[]>(`/portfolios/${encodeURIComponent(portfolioId)}/stress-tests`),
  deleteStressTestHistory: (portfolioId: string, testId: string) =>
    fetchUserApi<void>(`/portfolios/${encodeURIComponent(portfolioId)}/stress-tests/${encodeURIComponent(testId)}`, {
      method: "DELETE",
    }),
  stressTest: (portfolioId: string, data: StressTestInput) =>
    fetchUserApi<StressResultOut[]>(`/portfolios/${encodeURIComponent(portfolioId)}/stress-test`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  rebalance: (portfolioId: string, data: RebalanceInput) =>
    fetchUserApi<RebalanceResponse>(`/portfolios/${encodeURIComponent(portfolioId)}/rebalance`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
}

// ── Tipos F-012 R-007/R-008 ────────────────────────────────────────────────
export interface UserProfileOut {
  id: string
  email?: string
  display_name: string | null
  first_name?: string | null
  last_name?: string | null
  birth_date?: string | null
  currency: string
  risk_profile: string | null
  created_at: string
}

export interface UserPreferencesOut {
  theme: string
  language: string
  default_portfolio_id: string | null
  llm_model?: string | null
  onboarding_completed: boolean
}

// ── Tipos F-019 (selección de modelo del chat) ─────────────────────────────
export interface ChatModelInfo {
  id: string
  label: string
  description: string
}

export interface ChatModelsResponse {
  default: string
  models: ChatModelInfo[]
}

export interface UserMeResponse {
  profile: UserProfileOut
  preferences: UserPreferencesOut
}

export interface UserProfileUpdate {
  display_name?: string | null
  first_name?: string | null
  last_name?: string | null
  birth_date?: string | null
  currency?: string
  risk_profile?: string | null
}

export interface UserPreferencesUpdate {
  theme?: string
  language?: string
  default_portfolio_id?: string | null
  llm_model?: string | null
  onboarding_completed?: boolean
}

// ── Tipos F-022 R-001 (Portfolio CRUD) ─────────────────────────────────────────
export interface PortfolioCreateInput {
  name: string
  description?: string
  currency?: string
  benchmark?: string
}

export interface PortfolioUpdateInput {
  name?: string
  description?: string
  currency?: string
  benchmark?: string
  is_default?: boolean
}

export interface AssetCreateInput {
  symbol: string
  asset_type?: string
  name?: string
  quantity: number
  avg_buy_price?: number
  currency?: string
  notes?: string
}

export interface AssetUpdateInput {
  quantity?: number
  avg_buy_price?: number
  notes?: string
}

export interface StressScenarioInput {
  name: string
  shock_pct: number
}

export interface StressTestInput {
  scenarios: StressScenarioInput[]
}

export interface StressPerAsset {
  symbol: string
  weight_pct: number
  beta: number
  impact_pct: number
}

export interface StressResultOut {
  scenario: string
  shock_pct: number
  portfolio_impact_pct: number
  current_value: number
  stressed_value: number
  impact_value: number
  historical_series?: { date: string; value: number }[]
  per_asset: StressPerAsset[]
}

export interface StressHistoryOut {
  id: string
  portfolio_id: string
  name: string | null
  scenarios: StressScenarioInput[]
  results: StressResultOut[]
  created_at: string
}

export interface RebalanceTargetInput {
  symbol: string
  target_weight: number
}

export interface RebalanceInput {
  targets: RebalanceTargetInput[]
}

export interface RebalanceResultOut {
  symbol: string
  current_weight: number
  target_weight: number
  current_value: number
  target_value: number
  delta_units: number
  delta_value: number
}

export interface RebalanceResponse {
  disclaimer: string
  results: RebalanceResultOut[]
}

/**
 * Variante de `fetchApi` para endpoints `/user/*`. Reproduce el interceptor JWT
 * (adjunta Bearer si hay sesión, `signOut` en 401) sobre `API_BASE`, pero SIN
 * la lógica de reintentos con backoff (esos reintentos son adecuados para el
 * wake-up de Render en endpoints públicos, no para endpoints autenticados de
 * cuenta). `fetchApi` (R-006) NO se modifica.
 */
async function fetchUserApi<T>(path: string, init?: RequestInit): Promise<T> {
  const result = await supabase.auth.getSession()
  const session = result?.data?.session
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  }
  if (session?.access_token) {
    headers["Authorization"] = `Bearer ${session.access_token}`
  }
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })
  if (res.status === 401) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    // El JWT local puede seguir sin expirar aunque la cuenta ya no exista en
    // el backend (borrado GDPR): forzamos el signOut local para que el resto
    // de la UI (topbar, etc.) deje de mostrar al usuario como logado.
    await supabase.auth.signOut({ scope: "local" }).catch(() => {})
    throw new Error(err.detail || "Sesión expirada, vuelve a iniciar sesión")
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || `API error: ${res.status}`)
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

/**
 * Variante que devuelve la Response cruda — necesaria para export (blob).
 * Reproduce el interceptor JWT (R-006) pero devuelve el Response en vez de
 * parsear JSON, ya que `/user/export` sirve un blob.
 */
async function fetchUserRaw(path: string, init?: RequestInit): Promise<Response> {
  const result = await supabase.auth.getSession()
  const session = result?.data?.session
  const headers: Record<string, string> = {
    ...(init?.headers as Record<string, string> | undefined),
  }
  if (session?.access_token) {
    headers["Authorization"] = `Bearer ${session.access_token}`
  }
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })
  if (res.status === 401) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => {})
    throw new Error("Sesión expirada, vuelve a iniciar sesión")
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || `API error: ${res.status}`)
  }
  return res
}
