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
  holdings: HoldingResult[]
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"

const RETRY_MAX = 3
const RETRY_DELAY = 2000

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function fetchApi<T>(path: string, init?: RequestInit, retries = RETRY_MAX): Promise<T> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        headers: { "Content-Type": "application/json", ...init?.headers },
        ...init,
        signal: init?.signal,
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }))
        throw new Error(err.detail || `API error: ${res.status}`)
      }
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

export const api = {
  health: () => fetchApi<{ status: string }>("/health"),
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
  compareAssets: (tickers: string[], period = "1y") =>
    fetchApi<CompareResponse>(`/compare?tickers=${tickers.map(encodeURIComponent).join(",")}&period=${period}`),
  riskAnalyze: (holdings: { ticker: string; weight: number }[]) =>
    fetchApi<RiskResponse>("/risk/analyze", {
      method: "POST",
      body: JSON.stringify({ holdings }),
    }),
}
