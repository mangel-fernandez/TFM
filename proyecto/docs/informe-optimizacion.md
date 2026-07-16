# Informe de optimización — AI Portfolio Analyzer

> Fecha: 2026-07-02 · Auditoría completa del código (backend, frontend, IA/RAG, tests, infra)
> Contexto: TFM con expectativas altas. Cada punto indica **Impacto** (para la nota/valor del TFM y para el producto) y **Esfuerzo** estimado.

> [!IMPORTANT] Nota de vigencia (revisado 2026-07-16)
> Este informe es una **fotografía histórica** del proyecto en la fecha indicada (13 features, 123 tests). El proyecto ha avanzado mucho desde entonces (hoy: 30 features, 385 tests) y varios de los hallazgos ya están resueltos. El cuerpo del documento se conserva **sin modificar** como registro de la auditoría original; la tabla siguiente indica el estado real de cada punto verificado contra el código actual.
>
> | § | Hallazgo | Estado (2026-07-16) | Evidencia |
> |---|---|---|---|
> | 1.1 | Chat con heurísticas de keywords, no agentic | ✅ Resuelto | F-014 — tool use nativo (`services/chat_tools.py`) |
> | 1.2 | Sin streaming de respuesta | ✅ Resuelto | F-014 — SSE (`POST /chat/stream`) |
> | 1.3 | Sin evaluación cuantitativa del RAG | ⚠️ Sigue abierto | No implementado — ver Líneas Futuras en `memoria-tfm.md` |
> | 1.4 | RAG sin filtro temporal / sin índice HNSW-IVFFlat | ⚠️ Sigue abierto | Confirmado: sin índice aproximado sobre `embedding` |
> | 1.5 | El XGBoost del Lab no alimenta el cono mostrado | ✅ Resuelto | F-043 — predicción integrada y acotada (`quant/dispersion_model.py`) |
> | 1.6 | Risk-free rate hardcodeado (FRED sin usar) | ✅ Resuelto | FRED (`DGS3MO`) en uso, con fallback documentado |
> | 2.1 | Llamadas a proveedores externas secuenciales | ✅ Resuelto | `asyncio.gather` ya aplicado en `portfolio_service`, `risk_service`, `wealth_service`, `portfolio_crud_service`, `alerts_service`, `market_overview`, `asset_service` |
> | 2.2 | Caché con TTL único de 30s para todo | ✅ Resuelto | `services/market_cache.py` — 3 cachés (30s quotes / 10min series / 1h profiles) + last-good sin TTL. *(Corrección 2026-07-16: esta fila se marcó inicialmente "abierto" citando un `stack-tecnico.md` desactualizado.)* |
> | 2.3 | Errores silenciados (`except Exception: pass`) | ✅ Resuelto (2026-07-16) | `chat_service.py` ya logueaba; `news_service.py` corregido — el contador solo suma tras commit exitoso y los fallos se loguean |
> | 2.4 | Sin migraciones (Alembic) | ⚠️ Sigue abierto | Confirmado: `Base.metadata.create_all` en lifespan |
> | 2.5 | Rate limiting solo en 3 endpoints | ✅ Resuelto (2026-07-16) | Límites por IP añadidos a `/assets/*`, `/compare`, `/news/fetch`, `/quant/dispersion` |
> | 2.6 | Cabeceras de seguridad incompletas / CORS con `*` | ✅ Resuelto (2026-07-16) | CORS restringido a métodos/headers reales; CSP + cabeceras añadidas en `next.config.js` |
> | 2.7 | SQL crudo vs ORM inconsistente | ⚠️ Sigue abierto (aceptado) | Documentado como decisión consciente en `memoria-tfm.md` §6 |
> | 3.1 | Todo el frontend es Client Component | ⚠️ Sigue abierto | Confirmado: 13/16 páginas siguen `"use client"` |
> | 3.2 | Sin librería de data-fetching | ⚠️ Sigue abierto (decisión vigente) | Confirmado en `stack-tecnico.md` §1.1 |
> | 3.3 | Dashboard no carga la cartera real del usuario | ✅ Resuelto | `app/page.tsx` ya llama a `api.listPortfolios()` y selecciona la cartera por defecto |
> | 3.4 | i18n declarado pero no implementado | ✅ Resuelto | F-018/F-023/F-024 — i18n ES/EN completo |
> | 4.1 | Sin CI en GitHub Actions | ⚠️ Sigue abierto | Confirmado: no existe `.github/workflows/` |
> | 4.2 | Sin medición de cobertura | ⚠️ Sigue abierto | Sin config de cobertura en pytest/vitest |
> | 4.3 | Sin tests E2E | ✅ Resuelto | F-025 — smoke E2E con Playwright |
> | 4.4 | Cold start de Render sin mitigar | 🟡 Parcial | `BackendWakeBanner` mitiga la percepción; sin ping activo (UptimeRobot) confirmado en producción |
>
> Detalle completo y verificado del estado actual del proyecto: [`memoria-tfm.md`](../../memoria-tfm.md).

## Resumen ejecutivo

El proyecto está en buen estado: 13 features cerradas, 123 tests, auth completa con GDPR, desplegado en producción. Las mayores oportunidades no están en arreglar cosas rotas sino en **subir el nivel del componente de IA** (que hoy es más débil de lo que aparenta) y en **añadir el rigor de evaluación que un tribunal de máster en IA va a buscar**. Ordenado por retorno:

1. **El chat no es agentic de verdad** — usa heurísticas de keywords/regex para decidir qué contexto inyectar. Migrarlo a *tool use* nativo de Anthropic es el salto de calidad más rentable del proyecto.
2. **No hay evaluación cuantitativa de la IA** (ni del RAG ni del modelo XGBoost). Para un TFM, esto vale más que cualquier feature nueva.
3. **El modelo XGBoost del Lab no alimenta la predicción que se muestra** — incoherencia que un tribunal técnico detectaría.
4. **No hay CI en GitHub** — barato de añadir y muy visible.
5. Rendimiento backend: llamadas secuenciales que deberían ser concurrentes y una caché con TTL único mal dimensionado.

---

## 1. Componente IA — la sección que más pesa en un TFM de IA

### 1.1 Chat: de heurísticas de keywords a tool use real — **Impacto: MUY ALTO · Esfuerzo: Medio**

`services/chat_service.py` decide qué contexto construir con `_has_keywords(message, "mercado", "índice", ...)` y extrae tickers con la regex `\b([A-Z]{1,5})\b` (que confunde cualquier palabra corta en mayúsculas con un ticker, y falla si el usuario escribe "aapl" en minúsculas dentro de una frase sin más señales).

**Propuesta:** exponer las funciones existentes (`search_assets`, `get_asset_detail`, `analyze_portfolio`, `search_news`) como *tools* en la llamada a `client.messages.create(tools=[...])` y dejar que el modelo decida qué llamar (bucle de tool use). Ventajas:
- Elimina toda la heurística frágil (~100 líneas de `_build_market_context`).
- El asistente pasa de "RAG con inyección de contexto por keywords" a **agente con function calling** — narrativa mucho más fuerte para la memoria del TFM.
- Permite consultas compuestas ("compara AAPL con MSFT y dime cuál encaja mejor en mi cartera") que hoy son imposibles.

### 1.2 Streaming de respuestas del chat — **Impacto: Alto (UX/demo) · Esfuerzo: Bajo-Medio**

Hoy la respuesta llega completa (hasta 1024 tokens de golpe, con Render frío puede ser >10s en blanco). `AsyncAnthropic` soporta `client.messages.stream(...)`; FastAPI soporta `StreamingResponse` (SSE). En la demo ante el tribunal, ver el texto aparecer en tiempo real marca diferencia.

### 1.3 Evaluación del RAG — **Impacto: MUY ALTO (académico) · Esfuerzo: Medio**

No existe ninguna métrica del sistema de recuperación. Propuesta mínima viable:
- Dataset de ~30-50 pares (pregunta → noticias relevantes esperadas) construido a mano.
- Medir precision@k / recall@k / MRR de la búsqueda vectorial actual.
- Comparar 2-3 variantes: solo-vector vs BM25 vs híbrido; `all-MiniLM-L6-v2` vs un modelo multilingüe (las queries son en español, el modelo actual es principalmente inglés — **mismatch de idioma no documentado**).
- Una tabla de resultados en la memoria del TFM convierte "usé pgvector" en "evalué y justifiqué la elección".

### 1.4 Calidad del RAG en sí — **Impacto: Medio · Esfuerzo: Bajo-Medio**

- `search_news` no filtra por fecha: una noticia de hace meses puede ganar a una de hoy solo por similitud. Añadir decay temporal o filtro de ventana.
- Solo se indexa el titular (`f"{ticker}: {title}"`) — si Finnhub da `summary`, indexarlo mejora la señal.
- No hay índice HNSW/IVFFlat en la columna `embedding` (búsqueda secuencial; irrelevante con pocos datos, pero mencionar el plan de indexación en la memoria demuestra criterio).

### 1.5 Modelo de dispersión (Lab): el XGBoost no se usa para lo que se muestra — **Impacto: ALTO (riesgo académico) · Esfuerzo: Medio**

En `quant/dispersion_model.py` se entrena un `XGBRegressor` con validación `TimeSeriesSplit` y se reporta su MAPE… pero el **cono de dispersión que ve el usuario se calcula con percentiles empíricos de los retornos históricos** (`np.percentile(returns, 10/90)`), no con el modelo. El ML entrenado solo aporta el MAPE informativo. Si un miembro del tribunal lee el código, esta desconexión es la crítica más fácil de hacer.

Opciones (cualquiera de las dos es defendible):
- **a)** Usar XGBoost con `objective="reg:quantileerror"` (quantile regression) para predecir p10/p50/p90 reales, y comparar contra el baseline empírico (walk-forward). Esto además genera material de evaluación para la memoria.
- **b)** Ser honesto en código y UI: renombrar a "cono empírico + diagnóstico ML" y documentar por qué el baseline empírico es el que se muestra.

Además: el cono compone el percentil diario a d días como `(1+p)^d`, lo que sobreestima la divergencia (los extremos diarios no se repiten d días seguidos); lo estándar es escalar con `√d` sobre la volatilidad o simular (Monte Carlo bootstrap de retornos). Fácil de corregir y de justificar teóricamente.

### 1.6 Riesgo: risk-free rate hardcodeado — **Impacto: Bajo-Medio · Esfuerzo: Bajo**

`portfolio_service.py` usa `rf = 0.05` fijo para el Sharpe. En `config.py` existe `fred_api_key` **sin usar en ningún sitio**: obtener el T-bill 3M de FRED (con fallback al 0.05) cierra el círculo y elimina config muerta.

---

## 2. Backend — rendimiento y robustez

### 2.1 Llamadas secuenciales que deberían ser concurrentes — **Impacto: Alto (latencia) · Esfuerzo: Bajo**

- `portfolio_service.analyze_portfolio`: perfil + serie de precios **por ticker en bucle secuencial**. Con 10 activos son ~20 llamadas HTTP en serie → varios segundos evitables. `asyncio.gather` por ticker.
- `risk_service.analyze_risk`: mismo patrón.
- `chat_service._build_portfolio_context`: `await _get_quote(...)` en bucle for.
- `news_service.fetch_news_for_tickers`: tickers en serie, y un `SELECT` por artículo para deduplicar (N+1) — se puede resolver con un solo `SELECT ... WHERE url IN (...)` o `INSERT ... ON CONFLICT DO NOTHING`.

### 2.2 Caché con TTL único de 30s — **Impacto: Medio-Alto · Esfuerzo: Bajo**

`market_cache.py` usa una sola `TTLCache(maxsize=512, ttl=30)` para todo. Consecuencias:
- **Candles de 1 año** (datos que no cambian intradía) expiran a los 30s → se repite la llamada más cara de Finnhub constantemente. Con el rate limit de 60 req/min del free tier, esto es lo primero que agota la cuota.
- Perfiles de empresa (cambian ~nunca) también expiran a los 30s.

Propuesta: cachés separadas por tipo — quotes 30-60s, candles 1-4h, profiles 24h, news 10-15min, search 5min. Son 10 líneas de cambio y reduce drásticamente las llamadas a Finnhub. (Nota: la caché in-memory se pierde con cada sleep de Render free tier; si se quiere ir más lejos, persistir candles en Postgres, pero el TTL diferenciado ya resuelve el 80%.)

### 2.3 Errores silenciados en masa — **Impacto: Medio-Alto (mantenibilidad) · Esfuerzo: Medio**

Patrón repetido: `except Exception: pass` / `return ""` / `return None` sin log en `chat_service` (`_save_chat`, `_build_portfolio_context`), `news_service` (commit silenciado, y en `fetch_news_for_tickers` **el `except` incrementa `imported += 1` sobre un artículo que falló** — el contador miente), `finnhub_client` (esto sí loguea, bien). Un fallo de BD en producción hoy es invisible.

Propuesta: `logger.warning/exception` en cada rama de excepción + configuración de logging estructurado (nivel, formato con timestamp) en `main.py` en vez de `print()`. Opcional de alto valor/coste cero: **Sentry free tier** en backend y frontend — observabilidad real en producción y una línea más para la memoria.

### 2.4 Sin migraciones de esquema — **Impacto: Medio · Esfuerzo: Medio**

El esquema se crea con `Base.metadata.create_all` en el lifespan + DDL ad-hoc (extensión pgvector, constraint FK de `chat_history` con `DO $$ ... $$`). Funciona, pero: no hay historial de esquema, `create_all` no altera tablas existentes (cambiar un modelo no migra nada), y el arranque ejecuta DDL en cada cold start de Render (lo ralentiza). **Alembic** es el estándar y en la memoria del TFM "gestión de esquema con migraciones versionadas" suena mucho mejor que "create_all al arrancar".

### 2.5 Cobertura del rate limiting — **Impacto: Medio (seguridad/coste) · Esfuerzo: Bajo**

Solo 3 endpoints tienen `@limiter.limit`: chat (30/min) y 2 de portfolios (10/min). Los endpoints que queman cuota de Finnhub (`/assets/search`, `/assets/{t}/history`, `/compare`, `/news/fetch`) y el de cómputo pesado (`/quant/dispersion`) no tienen límite. Un scraper o un bucle accidental del frontend agota la API key. Añadir un límite por defecto razonable (p. ej. 60/min por IP) y límites estrictos en los caros.

### 2.6 Cabeceras de seguridad incompletas — **Impacto: Bajo-Medio · Esfuerzo: Bajo**

El middleware añade `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`. Faltan `Strict-Transport-Security` (backend sirve por HTTPS en Render) y una `Content-Security-Policy` en el **frontend** (Next.js headers() en `next.config`). CORS usa `allow_methods=["*"], allow_headers=["*"]` con `allow_credentials=True` — restringir a los métodos/headers reales es gratis.

### 2.7 SQL crudo vs ORM — **Impacto: Bajo · Esfuerzo: Medio**

`chat_service` usa `text("SELECT ...")` mientras `news_service` usa el ORM. No es un bug (los parámetros van bindeados), pero la inconsistencia de estilo es visible en una revisión de código. Unificar o justificar en la memoria.

---

## 3. Frontend

### 3.1 Todo es client-side — **Impacto: Medio-Alto · Esfuerzo: Medio-Alto**

Las 12 páginas son `"use client"`. Con Next.js 16 recién adoptado (F-013), no se aprovecha nada de App Router: ni Server Components, ni streaming SSR, ni caché de datos del lado servidor. Consecuencias: bundle JS mayor, First Contentful Paint peor, SEO nulo (todo se pinta en cliente), y de cara al TFM se está pagando la complejidad de Next 16 sin usar su valor diferencial. Candidatas fáciles a Server Component: Dashboard (sección mercado), `/news`, `/asset/[ticker]` (datos iniciales servidor + interactividad cliente).

### 3.2 Sin librería de data-fetching — **Impacto: Medio · Esfuerzo: Medio**

`lib/api.ts` hace fetch manual sin deduplicación, sin revalidación, sin caché de cliente, y cada página gestiona su propio `loading/error/data` a mano. **TanStack Query** (o SWR) elimina ese boilerplate, da retry/cache/refetch-on-focus gratis, y simplificaría el retry manual de Render wake-up. Además hay triplicación interna: `fetchApi` / `fetchUserApi` / `fetchUserRaw` comparten el 80% del código (interceptor JWT + manejo 401) — unificable en una sola función con opciones.

### 3.3 Dashboard no carga la cartera del usuario autenticado — **Impacto: Medio-Alto (producto) · Esfuerzo: Bajo-Medio**

Gap ya documentado en `workspace_state.md`: los KPIs del Dashboard solo salen de `sessionStorage`. Un usuario autenticado con cartera guardada (`is_default`) ve el dashboard vacío en cada sesión nueva. El backend ya expone todo lo necesario (`/portfolios` + `/portfolio/analyze`); es cerrar el circuito en `app/page.tsx`. Es la mejora de producto más visible para la demo.

### 3.4 i18n declarado pero no implementado — **Impacto: Bajo · Esfuerzo: Alto (o Bajo si se recorta)**

Las preferencias de usuario tienen campo `language`, pero todos los textos están hardcodeados en español. O se implementa i18n mínimo (next-intl) o se retira el campo de la UI para no exponer una promesa incumplida ante el tribunal. Recomendación: retirarlo (honestidad barata) y documentarlo como trabajo futuro.

---

## 4. Calidad, CI/CD y observabilidad

### 4.1 No hay CI en GitHub — **Impacto: ALTO (visibilidad/rigor) · Esfuerzo: Bajo**

No existe `.github/workflows/`. Los 123 tests solo se ejecutan localmente vía harness. Un workflow de GitHub Actions con dos jobs (backend: `ruff` + `pytest`; frontend: `eslint` + `vitest` + `next build`) en cada push/PR:
- Habría detectado el bug de Suspense de `/login` **antes** del deploy (el build de producción falla en CI).
- Da badge verde en el README — señal inmediata de calidad para cualquiera que abra el repo.
- ~1 hora de trabajo.

### 4.2 Sin medición de cobertura — **Impacto: Medio · Esfuerzo: Bajo**

123 tests pero ninguna cifra de cobertura. `pytest --cov` + `vitest --coverage` en CI, y la cifra (aunque no sea 90%) va a la memoria del TFM con su justificación.

### 4.3 Sin tests E2E — **Impacto: Medio · Esfuerzo: Medio**

Todo el testing es unitario/componente. Un smoke E2E con Playwright (5-6 flujos: búsqueda, ficha de activo, análisis de cartera, login, chat) protege exactamente el tipo de regresión que los tests unitarios no vieron (el bug de Suspense, el fallo de índices de Finnhub). Ejecutable contra local en CI.

### 4.4 Cold start de Render sin mitigar — **Impacto: Bajo-Medio (demo) · Esfuerzo: Trivial**

El backend duerme a los 15 min. Ya hay retry en el frontend, pero **para el día de la defensa**: un ping de UptimeRobot (free) cada 10 min al `/health` mantiene el servicio caliente. Configurarlo antes de la presentación.

---

## 5. Priorización recomendada

Si solo hubiera tiempo para cinco cosas, en este orden:

| # | Acción | Por qué primero |
|---|--------|-----------------|
| 1 | **Chat con tool use nativo** (§1.1) + streaming (§1.2) | Transforma el componente IA de heurístico a agentic — es el corazón de un TFM de "desarrollo con IA" |
| 2 | **Evaluación cuantitativa** del RAG (§1.3) y del modelo de dispersión (§1.5) | Es lo que diferencia un TFM notable de uno sobresaliente: medir, comparar, justificar |
| 3 | **CI en GitHub Actions** + cobertura (§4.1, §4.2) | 1-2 horas, visibilidad máxima, previene regresiones de build |
| 4 | **Concurrencia + TTLs de caché** (§2.1, §2.2) | Latencia percibida y cuota Finnhub — mejora directa de la demo |
| 5 | **Dashboard con cartera del usuario** (§3.3) | El gap de producto más visible en la demo en vivo |

El resto (Alembic, Sentry, rate limiting ampliado, Server Components, E2E) son mejoras sólidas para incluir como "trabajo futuro" razonado en la memoria si no da tiempo — un apartado de limitaciones bien argumentado también puntúa.
