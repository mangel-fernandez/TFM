# Database Schema — AI Portfolio Analyzer

## Connection

| Variable | Default | Current |
|---|---|---|
| `DATABASE_URL` | `postgresql+asyncpg://postgres:postgres@localhost:5432/portfolio_analyzer` | `postgresql+asyncpg://postgres:<password>@db.<supabase-project-ref>.supabase.co:5432/postgres?ssl=require` |
| `DATABASE_URL_SYNC` | `postgresql://postgres:postgres@localhost:5432/portfolio_analyzer` | `postgresql://postgres:<password>@db.<supabase-project-ref>.supabase.co:5432/postgres?sslmode=require` |
| Provider | Local Docker (postgres:16-alpine + pgvector) | Supabase Cloud (Postgres 17 + pgvector) |

Configuration in `src/backend/core/config.py` — loaded via `SettingsConfigDict(env_file=".env", extra="ignore")`.

Engine created in `src/backend/db/session.py` using `create_async_engine(settings.database_url, echo=settings.debug)`.

---

## Extension

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

Applied at startup in `main.py` lifespan and via `docker/init-db.sql` for local Docker.

---

## Table: `news_articles`

**SQLAlchemy model**: `models.news.NewsArticle`  
**Base class**: `db.session.Base` (DeclarativeBase)

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `url` | `String(2048)` | `PRIMARY KEY` | Canonical URL (dedup key) |
| `ticker` | `String(20)` | `NOT NULL, INDEX` | e.g. `^GSPC`, `AAPL` |
| `title` | `String(512)` | `NOT NULL` | Headline text |
| `publisher` | `String(256)` | `NULLABLE` | Display name, e.g. `"Reuters"` |
| `published_at` | `DateTime(timezone=True)` | `NULLABLE, INDEX` | From yfinance pubDate |
| `embedding` | `Vector(384)` | `NULLABLE` | all-MiniLM-L6-v2 embedding |
| `created_at` | `DateTime(timezone=True)` | `server_default=func.now()` | Insert timestamp |

**Indexes**:
- `ix_news_articles_ticker` on `ticker`
- `ix_news_articles_published_at` on `published_at`

**Vector index** (not yet created — requires `IVFFlat` or `HNSW` for production):
```sql
CREATE INDEX ON news_articles USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
```

**Created by**: lifespan handler in `main.py` via `Base.metadata.create_all`.

---

## Tables: user-owned (RLS por `user_id`)

Todas viven en Supabase PostgreSQL con Row Level Security activo (política `auth.uid() = user_id` o equivalente vía `portfolio_id`). El backend añade `WHERE user_id = :uid` en sus queries como defensa en profundidad, no como sustituto de RLS.

| Tabla | Columnas clave | FK → | `ON DELETE` | Límite de negocio |
|---|---|---|---|---|
| `user_profiles` | `id` (PK, = `auth.users.id`), `display_name`, `first_name`, `last_name`, `birth_date`, `currency`, `risk_profile`, `created_at`, `updated_at` | `id → auth.users.id` | `CASCADE` | 1:1 con el usuario |
| `user_preferences` | `user_id` (PK), `theme`, `language`, `default_portfolio_id`, `onboarding_completed`, `llm_model`, `updated_at` | `user_id → auth.users.id` · `default_portfolio_id → portfolios.id` | `CASCADE` · `SET NULL` | 1:1 con el usuario |
| `portfolios` | `id` (PK), `user_id`, `name`, `description`, `currency`, `benchmark`, `is_default`, `created_at`, `updated_at` | `user_id → auth.users.id` | `CASCADE` | máx. 5 por usuario |
| `portfolio_assets` | `id` (PK), `portfolio_id`, `symbol`, `asset_type`, `name`, `quantity`, `avg_buy_price`, `currency`, `notes`, `added_at`, `updated_at` | `portfolio_id → portfolios.id` | `CASCADE` | máx. 50 por cartera |
| `portfolio_stress_tests` | `id` (PK), `portfolio_id`, resultado de la simulación, `created_at` | `portfolio_id → portfolios.id` | `CASCADE` | historial por cartera |
| `chat_history` | `id` (PK), `user_id`, `role`, `content`, `created_at` | `user_id → auth.users.id` (`chat_history_user_id_fk`; la duplicada `_fkey` se eliminó el 2026-07-16, migración `drop_duplicate_chat_history_user_fk`) | `CASCADE` | últimos 10 mensajes cargados |
| `alerts` | `id` (PK), `user_id`, `symbol`, `alert_type`, `threshold`, `is_active`, `triggered_at`, `created_at` | `user_id → auth.users.id` | `CASCADE` | máx. 10 por usuario |
| `user_watchlist` | `user_id`, `symbol`, `added_at` | `user_id → auth.users.id` | `CASCADE` | máx. 3 por usuario |
| `analysis_history` | `id` (PK), `user_id`, `portfolio_id`, resultado del análisis, `created_at` | `user_id → auth.users.id` · `portfolio_id → portfolios.id` | `CASCADE` · `SET NULL` | — |

**Borrado GDPR**: `DELETE /user/account` solo invoca `admin.auth.admin.delete_user(user_id)` (Supabase Admin API, clave *service role*) — no hay `DELETE` manual tabla a tabla. Todas las cascadas anteriores se resuelven en una única transacción atómica a nivel del motor de PostgreSQL; verificado directamente contra `pg_constraint` en producción (2026-07-15).

---

## Pydantic Schemas (API Contracts)

These define request/response shapes. They live in `src/backend/schemas/` and are NOT stored in DB.

### `schemas/asset.py`

```python
AssetResult:
  ticker: str          # AAPL, ^GSPC
  name: str            # "Apple Inc."
  type: str            # "stock" | "etf" | "crypto" | "fund" | "other"
  price: float | None
  currency: str | None # "USD"
  change_pct: float | None

SearchResponse:
  query: str
  results: list[AssetResult]

NewsItem:
  title: str
  publisher: str
  link: str
  published_date: str | None   # ISO datetime string from yfinance

AssetDetail:
  ticker: str
  name: str
  type: str
  sector: str | None
  industry: str | None
  market_cap: float | None
  pe_ratio: float | None
  volume: int | None
  week_52_low: float | None
  week_52_high: float | None
  price: float | None
  currency: str | None
  change_pct: float | None
  news: list[NewsItem] | None

HistoryPoint:
  date: str
  open: float
  high: float
  low: float
  close: float
  volume: int
```

### `schemas/news.py`

```python
FetchRequest:
  tickers: list[str]

FetchResponse:
  fetched: int         # Count of newly imported articles

NewsArticleOut:
  url: str
  ticker: str
  title: str
  publisher: str | None
  published_at: datetime | None
  score: float | None  # Cosine similarity × 1 (semantic search only)

SearchResponse:
  query: str
  results: list[NewsArticleOut]

RecentResponse:
  results: list[NewsArticleOut]
```

### `schemas/portfolio.py`

```python
HoldingInput:
  ticker: str
  weight: float        # gt=0 (e.g. 0.25 = 25%)

PortfolioRequest:
  holdings: list[HoldingInput]  # min_length=1

HoldingResult:
  ticker: str
  name: str
  weight: float
  contribution_risk: float | None
  contribution_return: float | None

PortfolioResponse:
  sharpe_ratio: float | None
  annualized_volatility: float | None
  max_drawdown: float | None
  total_return: float | None
  annualized_return: float | None
  top_holding_pct: float | None
  top3_pct: float | None
  hhi: float | None
  holdings: list[HoldingResult]
```

### `schemas/risk.py`

```python
RiskHolding:
  ticker: str
  weight: float         # gt=0

RiskRequest:
  holdings: list[RiskHolding]  # min_length=1

SectorExposure:
  sector: str
  exposure_pct: float

CorrelationPair:
  asset_1: str
  asset_2: str
  correlation: float

RiskResponse:
  hhi: float
  top_holding_pct: float
  top3_pct: float
  num_sectors: int
  sector_exposure: list[SectorExposure]
  correlation_matrix: list[CorrelationPair]
  summary: str
```

### `schemas/chat.py`

```python
ChatMessage:
  role: str = "user"
  content: str

ChatRequest:
  message: str
  history: list[ChatMessage] = []

ChatResponse:
  reply: str
```

---

## Changes History

| Date | Change | File |
|---|---|---|
| 2026-06-16 | Initial: `news_articles` table + pgvector extension | `models/news.py`, `init-db.sql` |
| 2026-06-23 | Fix: updated yfinance news field access (nested `content` dict) for both `asset_service.py` and `news_service.py` | `asset_service.py`, `news_service.py` |
| 2026-06-23 | Fix: broadened exception catch in `search_news`/`recent_news` (OperationalError → Exception) | `news_service.py` |
| 2026-06-23 | Fix: `fetch_news_for_tickers` graceful degradation when `get_embeddings` fails (sentence_transformers missing) | `news_service.py` |
| 2026-06-23 | Config: migrated from class-based `Config` to `SettingsConfigDict(extra="ignore")` for Pydantic V2 + `.env` compatibility | `config.py` |
| 2026-06-23 | Connection: switched from local Docker postgres to Supabase Cloud | `.env`, `config.py` |
| 2026-07-16 | Docs: documented the 8 user-owned RLS tables (previously only `news_articles` was covered here) with FK/cascade behavior | `database-schema.md` |
| 2026-07-16 | Migration `drop_duplicate_chat_history_user_fk`: removed redundant `chat_history_user_id_fkey` (identical to `chat_history_user_id_fk`, both CASCADE) | Supabase |

---

## Fallback Behavior (No DB Available)

When Supabase is unreachable or credentials are wrong:

1. **`get_session_fallback()`** yields `None` instead of a session
2. **`recent_news(db=None)`** calls `recent_news_fallback()` — fetches from yfinance directly for 8 tickers
3. **`search_news(query, db=None)`** calls `search_news_fallback()` — if `sentence_transformers` missing, falls back to keyword counting
4. **`fetch_news_for_tickers`** tries embeddings; if they fail, counts articles without storing
5. **Lifespan** `CREATE EXTENSION vector` + `create_all` are wrapped in try/except
