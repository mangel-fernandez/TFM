# Stack técnico — AI Portfolio Analyzer

> **Obligatorio** antes de subagentes de implementación. Actualizado post refactorización v1.6.

---

## 1. Stack técnico

| Capa | Tecnología | Versión | Notas |
|---|---|---|---|
| Lenguaje principal | Python | 3.12+ | Backend FastAPI |
| Lenguaje(s) secundario(s) | TypeScript | 5.x | Frontend Next.js |
| Framework principal | FastAPI | 0.115+ | Backend REST |
| **Framework de testing** | pytest (backend) / Vitest (frontend) | última | **Crítico** — qa-engineer, tester |
| Base de datos | PostgreSQL vía Supabase Free | 16 | pgvector para búsqueda semántica |
| Auth | Supabase JWT **ES256 vía JWKS** (+ fallback legacy HS256) + PyJWT[crypto] | 2.15+ | Supabase firma con JWT signing keys (ES256); el backend valida contra el endpoint JWKS público con caché 1h (`core/auth.py`, hotfix 2026-07-03), con lista blanca de algoritmos asimétricos (ES256/RS256) y `alg` de la cabecera obligado a coincidir con el de la clave publicada (anti *algorithm confusion*). PyJWT sustituyó a python-jose el 2026-12-26 (abandonada, CVE sin corrección). RLS en tablas de usuario |
| Cache | cachetools (TTLCache in-memory) | 5.3+ | 3 cachés por tipo de dato: 30s (quotes), 10min (series de velas), 1h (profiles/metrics) + almacén "último valor bueno" sin TTL |
| Rate limiting | slowapi + TTLCache manual | 0.1.9+ | slowapi para endpoints globales, TTLCache para guests |
| Datos de mercado | Finnhub API (free tier) | — | 60 req/min, 20min delay US stocks |
| Datos cripto | Yahoo Finance (fallback no oficial) | — | Único proveedor de cripto; sin API oficial ni clave |
| Frontend | Next.js 16 (App Router) + React 19 | 16.4.6 (exacta) | TypeScript, Server Components. Versión fijada exacta tras el upgrade de seguridad del 2026-12-26 (16.2.9 → 16.4.6: 1 aviso crítico + 4 altos en producción); `overrides` en `package.json` para `baseline-browser-mapping`/`source-map-js` anidados en `next`. `npm audit --omit=dev` = 0 |
| Design system | Stitch ("Institutional Terminal") | — | Hanken Grotesk + JetBrains Mono, Tailwind CSS v3 |
| Quant | XGBoost + scikit-learn | 2.0+ / 1.4+ | Modelo de dispersión (cono p10/p50/p90) |
| Infraestructura / hosting | Render (backend) + Vercel (frontend) | — | Docker Compose para entorno local |
| CI/CD | GitHub Actions | — | `.github/workflows/ci.yml` (2026-07-16): backend (ruff + pytest + cobertura) y frontend (tsc + eslint + vitest + build) en cada push/PR a `master` |
| Gestor de paquetes | pip/uv (backend) / npm (frontend) | última | |

### 1.1 Patrones de diseño frontend

*Definidos por tech-analyst, consumidos por frontend-designer, qa-engineer y developer.*

| Aspecto | Decisión | Justificación |
|---|---|---|
| Design system | Stitch ("Institutional Terminal") | Estética profesional financiera, tokens en Tailwind |
| Tipografías | Hanken Grotesk (texto) + JetBrains Mono (datos) | Legibilidad + distinción visual datos numéricos |
| Iconografía | Material Symbols Outlined (variable font) | Sistema extensible, peso/relleno configurable |
| Estado global | Estado local React (`useState`/`useEffect`) — **sin librería** | Decisión vigente: no se instaló Zustand; el alcance actual no lo justifica |
| Fetching de datos | Capa propia `lib/api.ts` (`fetchApi` con retry ante cold start de Render + interceptor JWT) — **sin React Query** | Decisión vigente: la capa manual cubre el MVP. `fetchUserApi`/`fetchUserRaw` son variantes deliberadas para `/user/*` (R-006 de auth-frontend exige que NO compartan el retry de `fetchApi`) |
| Estilos | Tailwind CSS v3 con tokens Stitch | Utilidades + tokens semánticos (surface, ink, accent-terra) |
| Componentes servidor/cliente | Server Components por defecto; Client solo para interactividad | Rendimiento, menor JS bundle |
| Nombrado de componentes | PascalCase, sufijo descriptivo (`Table`, `Chart`, `Form`, `Card`) | Consistencia, legibilidad |
| Eventos | prefijo `on` (`onSelect`, `onSubmit`) | Convención React estándar |
| Props booleanas | prefijo `is`/`has` (`isLoading`, `hasError`) | Claridad semántica |
| Autenticación (cliente) | `@supabase/supabase-js` + `@supabase/ssr` | Cliente oficial Supabase. `@supabase/ssr` aporta `createBrowserClient`/`createServerClient` con manejo correcto de cookies en Next.js App Router (sustituye al deprecado `@supabase/auth-helpers-nextjs`) |

### Componentes adicionales

| Componente | Tecnología | Notas |
|---|---|---|
| ORM | SQLAlchemy 2.0 + asyncpg | Modelos declarativos y queries raw SQL |
| Vector DB | pgvector (extensión PostgreSQL) | RAG para noticias — embeddings 384 dims |
| Embeddings | HF Inference API (`all-MiniLM-L6-v2`) vía httpx | `services/embedding_service.py` llama a `api-inference.huggingface.co` (NO es modelo local). ⚠️ Endpoint legacy — HF migra a `router.huggingface.co`; riesgo de rotura futura |
| LLM | NVIDIA NIM `nvidia/nemotron-3.5-lightning-30b-a3b` vía SDK `openai` (base_url configurable). Hasta 2026-12-28 `openai/gpt-oss-120b`, retirado por NVIDIA | Free tier NVIDIA (mini-GATE 0 F-014, 2026-07-02). Proveedor intercambiable por env vars — Anthropic enchufable vía endpoint de compatibilidad OpenAI |
| Gráficos | Recharts (React) | Librería nativa React |
| Búsqueda semántica | pgvector + sentence-transformers | RAG sobre noticias y activos |
| Auth | Supabase JWT ES256/JWKS + fallback HS256 (PyJWT) | `get_current_user` (obligatorio) / `get_optional_user` (opcional). RLS en tablas de usuario |
| Auth (cliente frontend) | `@supabase/supabase-js` ^2.45 + `@supabase/ssr` ^0.5 | Cliente JS oficial para `signUp`, `signInWithPassword`, `signOut`, `onAuthStateChange`, `getSession` (magic link/`signInWithOtp` retirado 2026-07-16). `@supabase/ssr` para cookies SSR en App Router (`createBrowserClient`/`createServerClient`). Usa `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| Market data | Finnhub API (httpx async) | quote, profile, metrics, candles, search, company_news, general_news, peers |
| Cache L1 | cachetools TTLCache | TTL por tipo (`market_cache.py`): quotes 30s · series de velas 10min · profiles/metrics 1h · last-good sin caducidad (degradación ante fallo del proveedor) |
| Rate limiting | slowapi (global) + TTLCache manual (guests) | 30/min chat global, 10/min stress-test/rebalance. Guests: 10 msg/día por IP |
| Wealth management | numpy + pandas | stress-test (beta x shock), rebalance (delta units/value) |
| Quant lab | XGBoost + scikit-learn | Modelo de dispersión: cono p10/p50/p90, TimeSeriesSplit CV, media móvil óptima |
| Alertas | CRUD raw SQL | max 10 por usuario, tipos: price_above, price_below, change_pct |
| Reportes PDF | fpdf2 | Informes de cartera y activos descargables |
| HTTP client | httpx (async) | Llamadas a Finnhub y APIs externas |

---

## 2. Comandos esenciales

*Ejecutables desde la raíz de `proyecto/`.*

| Acción | Comando |
|---|---|
| Instalar dependencias backend | `cd src/backend && pip install -r requirements.txt` |
| Instalar dependencias frontend | `cd src/frontend && npm install` |
| Instalar Supabase JS (F-012, mini-GATE 0) | `cd src/frontend && npm install @supabase/supabase-js @supabase/ssr` |
| Ejecutar backend local | `cd src/backend && uvicorn main:app --reload` |
| Ejecutar frontend local | `cd src/frontend && npm run dev` |
| Ejecutar todos los servicios | `docker-compose up -d` (desde raíz) |
| Ejecutar tests backend | `cd src/backend && pytest` |
| Ejecutar tests frontend | `cd src/frontend && npm test` |
| Ejecutar tests un fichero (backend) | `cd src/backend && pytest tests/ruta/test.py -v` |
| Ejecutar tests un fichero (frontend) | `cd src/frontend && npm test -- --run ruta/test.tsx` |
| **Cobertura backend** | `cd .. && src/backend/.venv/Scripts/python.exe -m pytest tests/backend --cov --cov-report=term-missing` (config en `pyproject.toml`; ~70% a 2026-07-16) |
| **Cobertura frontend** | `cd src/frontend && npx vitest run --coverage` (config en `vitest.config.ts`; ejecuta ficheros en secuencial solo bajo `--coverage` — la instrumentación v8 añade contención suficiente para hacer intermitente un `waitFor` bajo paralelismo completo; ~68% a 2026-07-16) |
| Verificar proyecto | `.\infra\verify.ps1` o `./infra/verify.sh` — **ejecuta ambas suites** (pytest + vitest run) además de estructura/C3/Tanda B |
| Smoke bootstrap | `.\infra\smoke_bootstrap.ps1` o `./infra/smoke_bootstrap.sh` |
| Linter backend | `cd src/backend && ruff check .` |
| Linter frontend | `cd src/frontend && npm run lint` |
| Formateador backend | `cd src/backend && ruff format .` |
| Formateador frontend | `cd src/frontend && npm run format` |
| Build frontend | `cd src/frontend && npm run build` |
| Comprobar tipos (frontend) | `cd src/frontend && tsc --noEmit` |
| **Escaneo secretos (Tanda B)** | `N/A` — el CI (2026-07-16) corre tests/lint/build, no un scanner de secretos dedicado. Se ejecuta `grep` manual en code review. |
| **Audit dependencias (Tanda B)** | `N/A` — no integrado en CI. `pip-audit` / `npm audit` se ejecutan manualmente antes de GATE 2. |
| **Análisis estático SAST (Tanda B)** | `N/A` — sin herramienta SAST dedicada; `ruff check` (backend) y `tsc --noEmit`/`eslint` (frontend) ya corren en CI (`.github/workflows/ci.yml`) en cada push/PR, ver §2. |

---

## 3. Convenciones de código

### Nombrado
- Python: `snake_case` para funciones, variables, módulos; `PascalCase` para clases
- TypeScript/React: `camelCase` para funciones y variables; `PascalCase` para componentes y types
- Ficheros: `snake_case.py` (backend), `kebab-case.tsx` (frontend), `PascalCase.tsx` para componentes
- Tests: `test_{nombre}.py` / `{nombre}.test.tsx` — incluir ID `R-nnn` en nombre cuando corresponda

### Estructura de carpetas
- Backend: `src/backend/` con `api/`, `core/`, `models/`, `services/`, `schemas/`, `quant/`, `db/`
- Frontend: `src/frontend/` con App Router de Next.js, `components/`, `lib/`
- Tests: reflejan la estructura de `src/` (`tests/backend/`, `tests/frontend/`)

### Estilo de tests
- Backend: pytest con async support, fixtures en `conftest.py`
- Frontend: Vitest + React Testing Library
- IDs `R-nnn` en nombres de test para trazabilidad con Specs

### Manejo de errores
- Backend: HTTPException con códigos estándar, logging estructurado
- Frontend: ErrorBoundary por página, estados vacíos y loading visibles
- APIs externas: retry + fallback graceful, nunca cascada

### Test utilities
- Backend: `tests/backend/conftest.py` con fixtures de BD y mocks de APIs
- Frontend: `tests/frontend/setup.ts` con mocks de fetch y providers

---

## 4. Estado actual

**Fase:** MVP en producción — **backlog completo cerrado: 30 features `done`** (fuente de verdad única: `features.json`). No se duplica aquí la tabla de features para evitar drift.

### Funcionando

- **Market data:** Finnhub API (quote, profile, metrics, candles, search, company_news, general_news, peers) con cache L1 por tipo de dato (30s/10min/1h + last-good) y rate limiting por IP en los endpoints que queman cuota (2026-07-16)
- **Auth:** Supabase JWT ES256 verificado server-side vía JWKS (fallback HS256 legacy) con PyJWT, con lista blanca de algoritmos. Dos dependencias: `get_current_user` (401 si no auth) y `get_optional_user` (None si no auth)
- **Portfolio CRUD:** Crear/leer/actualizar/eliminar carteras y activos. Límites: 5 carteras, 50 activos/cartera. Cotización en tiempo real con gain_pct y tax_loss_flag
- **Wealth management:** stress-test (beta x shock por escenario) y rebalance (delta units/value con disclaimer legal). Rate limited 10/min
- **Chat RAG:** Contexto de cartera del usuario + noticias semánticas + datos de mercado. Historial persistido en `chat_history`. Guests: 10 msg/día por IP
- **Alertas:** CRUD con max 10 por usuario, tipos price_above/price_below/change_pct
- **Quant lab:** Modelo de dispersión XGBoost — cono p10/p50/p90, media móvil óptima, benchmark stats, model stats con MAPE CV. Timeout 10s
- **Noticias:** Finnhub company_news + general_news, almacenamiento con embeddings (HF Inference API, 384 dims), búsqueda semántica pgvector
- **Informes:** PDF descargable para cartera y activo individual (fpdf2)
- **Comparador:** 2-6 activos lado a lado con detalle + historial
- **Riesgos:** HHI, concentración top holding/top3, exposición sectorial, correlación entre activos, resumen textual
- **UI:** Design system Stitch aplicado — Sidebar fija, Topbar con GlobalSearch (Ctrl+K) + NotificationsPanel + LangSelector, FloatingAssistant (chat IA global), Footer con disclaimer + marca EU AI Act
- **i18n:** next-intl basado en cookie `NEXT_LOCALE` (ES/EN), diccionarios `messages/{es,en}.json` en paridad completa (F-023 + F-024 cerradas)
- **Security headers:** X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Strict-Transport-Security en middleware HTTP (backend) + Content-Security-Policy en `next.config.js` (frontend, 2026-07-16)
- **Chat agentic:** tool use nativo (6 tools solo lectura) + streaming SSE (`POST /chat/stream`), modelo por usuario (F-019) con whitelist server-side

### Pendiente / backlog

- Backlog de features: vacío — las 30 features de `features.json` están `done` (F-024 y F-025 incluidas)
- Operativos: deploys manuales a Vercel/Render (decisión humana), Supabase Email Templates

### Deuda técnica

- SEC-10 a SEC-13 (informativos) — documentados en audit de seguridad F-011
- Tanda B (secretos, audit deps, SAST) manual pre-GATE 2 (sin CI por decisión humana 2026-07-09 — límites de deploy del plan free de Render)
- Embeddings sobre endpoint legacy de HF Inference API (ver §1 Componentes)

---

## 5. Restricciones

| Restricción | Razón |
|---|---|
| APIs gratuitas o con plan free para datos financieros | TFM sin presupuesto (Finnhub free: 60 req/min, 20min delay US) |
| Sin recomendaciones de compra/venta | Cumplimiento legal y alcance del TFM. Disclaimers en rebalance y tax-loss |
| Sin predicción de mercados | Fuera de alcance académico. XGBoost modela dispersión, NO predice precio |
| PostgreSQL con pgvector | Búsqueda semántica sin coste adicional |
| Docker Compose para entorno local | Despliegue simple y reproducible |
| Python + FastAPI para backend | Stack solicitado por el alumno |
| Next.js + React + TypeScript para frontend | Stack solicitado por el alumno |
| Auth vía Supabase JWT | Verificación server-side ES256/JWKS (fallback HS256), sin gestión propia de contraseñas |
| Rate limiting para guests | 10 msg/día por IP en chat, 30/min global. Protección contra abuso |

### 5.1 Delta F-012 — Supabase JS en frontend (pendiente mini-GATE 0)

| Riesgo | Análisis | Mitigación |
|---|---|---|
| Conflicto de peer deps con Next.js 14.2 / React 18 | `@supabase/supabase-js@^2.45` no declara peer deps de React; `@supabase/ssr@^0.5` declara `next >= 12` y es compatible con App Router de Next 14.2 | Verificar tras `npm install` que no aparecen warnings de peer deps. Si los hubiera, fijar versión exacta en `package.json` |
| Cookies de `@supabase/ssr` vs middleware backend | Las cookies de sesión Supabase son gestionadas por el cliente Next.js (Route Handlers / Server Components) y no atraviesan el backend FastAPI: el frontend extrae el JWT y lo envía como `Authorization: Bearer` al backend, igual que hoy. CORS y security headers de `main.py` no se ven afectados | Documentar en F-012 que el flujo de auth es: Supabase JS (login) → token → header Authorization → `get_current_user` en backend |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` expuesta en cliente | Es el patrón oficial Supabase: la `anon key` está diseñada para ser pública. La seguridad real reside en RLS server-side (ya activo en `portfolios`, `portfolio_assets`, `chat_history`, `alerts`) y en la verificación JWT HS256 del backend | No exponer nunca la `service_role key` en frontend. Mantener RLS estricto en todas las tablas de usuario |

### 5.2 Delta F-014 — Cliente LLM agnóstico + NVIDIA NIM (mini-GATE 0 aprobado 2026-07-02)

**Cambio propuesto:** sustituir el uso directo del SDK `anthropic` en `chat_service.py` por el SDK `openai` con `base_url` configurable. Proveedor por defecto: **NVIDIA NIM** (`https://integrate.api.nvidia.com/v1`, modelo `openai/gpt-oss-120b`, free tier). Anthropic sigue siendo utilizable sin cambiar código vía su endpoint de compatibilidad OpenAI — solo cambian variables de entorno.

| Componente | Antes | Después |
|---|---|---|
| SDK LLM | `anthropic` (AsyncAnthropic) | `openai` (AsyncOpenAI, base_url configurable) |
| Proveedor por defecto | Anthropic Claude (haiku, API key de pago — nunca provista) | NVIDIA NIM `gpt-oss-120b` (gratis: 1.000 créditos, 40 req/min, ampliable) |
| Env vars | `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` | `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` (deprecando las ANTHROPIC_*) |
| Orquestación de contexto | Heurísticas keywords/regex | Tool use nativo (function calling) |
| Entrega de respuesta | Bloque completo | Streaming SSE |

| Riesgo | Análisis | Mitigación |
|---|---|---|
| Cuota free tier NVIDIA (40 RPM, créditos finitos) compartida entre todos los usos | Suficiente para desarrollo, demo y defensa del TFM; no para producto real. Cada request consume créditos variables según modelo | Rate limit propio ya existente (30/min en `/chat`, 10 msg/día guests). Documentar la cuota como limitación en la memoria. Créditos ampliables hasta ~5.000 vía formulario NVIDIA |
| Calidad de tool calling de `gpt-oss-120b` vs Claude | gpt-oss-120b soporta function calling nativo y structured outputs (confirmado en docs NVIDIA NIM). Calidad en español razonable pero no evaluada | Diseño agnóstico de proveedor permite swap sin código. Evaluación comparativa planificada como trabajo del TFM (informe optimización §1.3) |
| Privacidad: prompts viajan a DGX Cloud de NVIDIA | El contexto enviado es cartera del usuario + noticias públicas + mensaje. Sin credenciales ni PII más allá del contenido que el usuario escriba | Documentar en la sección de privacidad de la memoria. El system prompt ya prohíbe consejo de inversión |
| Streaming SSE a través de Render free tier | Render soporta SSE; riesgo de buffering en proxy | Verificar en producción tras deploy; fallback a respuesta no-streaming si el proveedor o la infra fallan |
| Conflictos de dependencias del SDK `openai` | Depende de `httpx` (ya presente) y `pydantic` v2 (ya presente). Sin conflictos esperados | `pip-audit` en Tanda B tras instalación |

---

## 6. Glosario de dominio

| Término | Definición |
|---|---|
| NAV | Net Asset Value — valor liquidativo de un fondo |
| ETF | Exchange Traded Fund — fondo que cotiza en bolsa |
| Ticker | Símbolo identificador de un activo (ej. AAPL, BTC) |
| Cartera / Portfolio | Conjunto de activos con ponderaciones |
| RAG | Retrieval-Augmented Generation — recuperación + generación con LLM |
| Embedding | Vector numérico que representa semánticamente un texto |
| Drawdown | Caída desde el máximo histórico |
| Sharpe Ratio | Medida de rentabilidad ajustada por riesgo |
| Volatilidad | Desviación típica de la rentabilidad |
| Concentración | Porcentaje de la cartera en un único activo/sector |
| Beta | Sensibilidad del activo respecto al benchmark (SPY) |
| HHI | Herfindahl-Hirschman Index — medida de concentración |
| Cono de dispersión | Rango de precios futuros estimado por percentiles (p10/p50/p90) |
| RLS | Row Level Security — políticas PostgreSQL que restringen filas por usuario |
| Tax-loss flag | Indicador de minusvalías latentes (> -15%) con fines informativos |

---

## 7. Inventario de API endpoints

Todos los routers montados bajo `/api/v1` en `main.py`. Middleware global: CORS, security headers, slowapi rate limiting.

| Router | Prefix | Auth | Endpoints principales |
|---|---|---|---|
| health | `/health` | ninguna | `GET /health` — healthcheck |
| assets | `/assets` | ninguna | `GET /assets/search?q=`, `GET /assets/batch?tickers=`, `GET /assets/{ticker}`, `GET /assets/{ticker}/history?period=` |
| portfolio | `/portfolio` | ninguna | `POST /portfolio/analyze` — análisis ad-hoc por holdings |
| news | `/news` | ninguna | `POST /news/fetch`, `GET /news/search?q=`, `GET /news/recent?limit=` |
| chat | `/chat` | `get_optional_user` | `POST /chat` (RAG, bloque completo), `POST /chat/stream` (SSE agentic F-014), `GET /chat/models` (catálogo F-019). Guest rate limit si no auth |
| reports | `/reports` | ninguna | `GET /reports/portfolio?holdings=`, `GET /reports/asset/{ticker}` |
| compare | `/compare` | ninguna | `GET /compare?tickers=&period=` |
| risk | `/risk` | ninguna | `POST /risk/analyze` |
| portfolios | `/portfolios` | `get_current_user` | **CRUD completo:** `GET/POST /portfolios`, `GET/PUT/DELETE /portfolios/{id}`, `GET/POST /portfolios/{id}/assets`, `PUT/DELETE /portfolios/{id}/assets/{aid}`, `POST /portfolios/{id}/stress-test`, `POST /portfolios/{id}/rebalance` |
| alerts | `/alerts` | `get_current_user` | `GET/POST /alerts`, `DELETE /alerts/{id}` |
| quant | `/quant` | ninguna | `GET /quant/dispersion/{symbol}?horizon=` |
| user | `/user` | `get_current_user` | `GET /user/me`, `PATCH /user/profile`, `PATCH /user/preferences`, export GDPR, `DELETE /user/me` (F-012/F-015/F-019) |
| market | `/market` | ninguna | `GET /market/overview` — 9 ETFs proxy con caché 300s (F-021) |
| watchlist | `/user/watchlist` | `get_current_user` | `GET/POST /user/watchlist`, `DELETE /user/watchlist/{symbol}` — máx 3 favoritos (F-021) |

---

## 8. Esquema de base de datos (Supabase PostgreSQL)

### Tablas públicas (sin RLS)

| Tabla | Propósito | Campos clave |
|---|---|---|
| `news_articles` | Noticias con embeddings para RAG | `url` (PK), `ticker`, `title`, `publisher`, `published_at`, `embedding` (vector 384), `created_at` |

### Tablas de usuario (con RLS por `user_id`)

| Tabla | Propósito | Campos clave | Límites |
|---|---|---|---|
| `portfolios` | Carteras del usuario | `id` (UUID PK), `user_id`, `name`, `description`, `currency`, `benchmark`, `is_default`, `created_at`, `updated_at` | max 5 por usuario |
| `portfolio_assets` | Activos dentro de una cartera | `id` (UUID PK), `portfolio_id` (FK), `symbol`, `asset_type`, `name`, `quantity`, `avg_buy_price`, `currency`, `notes`, `added_at`, `updated_at` | max 50 por cartera |
| `chat_history` | Historial de conversación del chat | `user_id`, `role`, `content`, `created_at` | últimos 10 mensajes cargados |
| `alerts` | Alertas de precio del usuario | `id` (UUID PK), `user_id`, `symbol`, `alert_type`, `threshold`, `is_active`, `triggered_at`, `created_at` | max 10 por usuario |

**RLS:** Las tablas de usuario tienen políticas Row Level Security en Supabase que filtran por `auth.uid() = user_id`. En el backend, las queries incluyen `WHERE user_id = :uid` como defensa en profundidad.

### Extensiones PostgreSQL

- `vector` (pgvector) — activada en lifespan de la app y en `docker/init-db.sql`

---

## 9. Rutas frontend

Todas las páginas usan el design system Stitch. Layout global (`LayoutShell`): `Sidebar` (nav fija 256px) + `Topbar` (GlobalSearch Ctrl+K, NotificationsPanel, LangSelector, settings, login) + `FloatingAssistant` (chat IA flotante en todas las rutas) + `Footer` (disclaimer legal + marca EU AI Act).

| Ruta | Página | Icono sidebar | Descripción |
|---|---|---|---|
| `/` | `app/page.tsx` | home | Dashboard — cards de carteras, MarketMonitor, WatchlistSection |
| `/portfolio` | `app/portfolio/page.tsx` | pie_chart | Workspace de carteras (Holdings/Riesgo/Stress/Rebalanceo, F-022) |
| `/news` | `app/news/page.tsx` | article | Noticias financieras |
| `/compare` | `app/compare/page.tsx` | compare_arrows | Comparador de activos |
| `/risk` | `app/risk/page.tsx` | warning | Análisis de riesgos |
| `/lab` | `app/lab/page.tsx` | biotech | Laboratorio quant (dispersión XGBoost) |
| `/asset/[ticker]` | `app/asset/[ticker]/page.tsx` | — | Ficha de activo (ruta dinámica) |
| `/login`, `/signup`, `/reset-password`, `/auth/callback` | `app/{login,signup,reset-password,auth}/` | — | Flujo auth Supabase (F-012) |
| `/onboarding` | `app/onboarding/page.tsx` | — | Wizard post-registro (divisa, riesgo, importación) |
| `/profile` | `app/profile/page.tsx` | — | Perfil + datos personales + GDPR (F-015) |
| `/settings` | `app/settings/page.tsx` | — | Ajustes: idioma, modelo LLM (F-019), preferencias |
| `/privacy` | `app/privacy/page.tsx` | — | Política de privacidad |

> La antigua página `/chat` fue eliminada — el asistente IA es ahora el widget global `FloatingAssistant` (`components/chat/FloatingAssistant.tsx`).

---

## 10. Checklist de completitud

- [x] Comandos §2 probados
- [x] Comandos **Tanda B** §2 definidos (secretos / audit / SAST) o `N/A` con justificación (MVP sin CI/CD — escaneos manuales en code review y pre-GATE 2)
- [x] Convenciones de nombrado claras
- [x] Estado actual refleja la realidad (F-001 a F-011, post v1.6)
- [x] Restricciones con el «por qué»
- [x] Glosario cubre términos no obvios
- [x] Inventario de endpoints documentado (§7)
- [x] Esquema de BD documentado (§8)
- [x] Rutas frontend documentadas (§9)
- [x] Mini-GATE 0 (delta Supabase JS frontend, F-012) aprobado 2026-06-30

---

*Última actualización: 2026-07-16*
*Responsable: orchestrator por orden humana (revisión de vigencia: cachés diferenciadas por tipo, backlog 30/30 cerrado, magic link retirado, CSP frontend + rate limiting ampliado 2026-07-16). Realineación anterior: 2026-07-09.*
