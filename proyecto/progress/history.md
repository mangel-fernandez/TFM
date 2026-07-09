# Historial de sesiones — proyecto

> Al cerrar: añadir entrada desde `templates/proyecto/progress-history-entry.md.template`

_Entradas anteriores aparecerán debajo de esta línea._

---

### 2026-06-30 — F-011 v1.6 Refactorización (audit retroactivo)

- **Feature:** F-011 — Refactorización v1.6 completa
- **Clasificación:** DB-HEAVY (LARGE + database-reviewer)
- **Pipeline:** Audit retroactivo del harness (feature implementada sin pipeline)
- **Fases cubiertas:** M (Finnhub), A (Auth JWT+RLS), B (Portfolio CRUD+Wealth), C (Chat+Alerts), D (Stitch Design System), E (XGBoost Dispersion Lab)
- **Subagentes invocados:** reviewer, security-auditor (×2), developer (backend + frontend)
- **Hallazgos totales:** 13 security + 12 reviewer = 25
- **Correcciones aplicadas:** 19 (1 Crítico, 3 Altos, 5 Medios, 4 Importantes, 6 Sugerencias)
- **Veredictos finales:** Reviewer PASS, Security PASS (tras re-audit)
- **GATE 2:** Aprobado
- **Tests:** 46/46 backend + frontend build limpio
- **Informes:** `review_v16.md`, `security_v16.md`, `security_v16_reaudit.md`

---

### 2026-07-01 — F-012 auth-frontend (pipeline LARGE completo)

- **Feature:** F-012 — Frontend de autenticación Supabase (Fase A.2)
- **Clasificación:** LARGE (auth + GDPR + multi-módulo + stack delta)
- **Pipeline:** SDD+TDD completo con 3 Gates HITL + mini-GATE 0
- **Scope:** Cliente Supabase, AuthProvider/useAuth, páginas /login /signup /onboarding /profile /privacy, interceptor JWT, CTA contextuales, endpoints GDPR (DELETE account + GET export), 5 endpoints user CRUD
- **Spec:** `docs/specs/auth-frontend.md` (730 líneas, 11 R-nnn, 57+ sub-escenarios)
- **mini-GATE 0:** `@supabase/supabase-js` + `@supabase/ssr` aprobados
- **GATE 1:** Spec aprobada 2026-06-30
- **Fase B:** Lotes cohesivos (Opción B): R-001 solo + L1 (R-002+R-006) + L2 (R-011+R-010a+R-010b) + L3 (R-003+R-004+R-005) + L4 (R-007+R-008+R-009)
- **Subagentes invocados:** spec-architect (×2), frontend-designer, database-reviewer, tech-analyst, qa-engineer (×5), developer (×7), code-auditor, reviewer, security-auditor
- **Code-auditor:** 14 refactors, 1 reversion, suite intacta
- **Reviewer:** PASS (0 Bloqueantes, 5 Importantes, 6 Sugerencias)
- **Security-auditor:** PASS (0 Críticos, 0 Altos, 4 Medios, 5 Informativos)
- **Tanda B:** Limpia (baseline secretos OK)
- **GATE 2:** Aprobado 2026-07-01
- **Tests:** 57 frontend + 65 backend + 1 xfailed = 122 tests
- **Ficheros nuevos:** ~30 frontend + 4 backend
- **Informes:** `pre_action_auth_frontend.md`, `design_frontend_auth.md`, `db_auth.md`, `refactor_auth_frontend.md`, `review_auth_frontend.md`, `security_auth_frontend.md`
- **Aprendizajes promovidos:** 6 (→ human-preferences.md: 5, → decisions-log.md: 1)
- **Deuda conocida:** home.test.tsx pre-existente (F-005), 9 CVEs pre-existentes (candidato F-013)

---

### 2026-07-01 — F-013 upgrade-frontend-deps (MEDIUM, sin pipeline)

- **Feature:** F-013 — Upgrade dependencias frontend (CVEs pre-existentes)
- **Clasificación:** MEDIUM (infra, sin comportamiento nuevo → sin Spec BDD)
- **Origen:** 9 CVEs detectadas en F-012 audit (1 crítica, 5 altas, 3 moderadas)
- **Upgrades:**
  - Next.js: 14.2.35 → 16.2.9
  - React / React-DOM: 18.3.x → 19.2.7
  - Vitest: 1.6.1 → 4.1.9
  - eslint: 8.57.1 → 10.6.0
  - eslint-config-next: 14.2.35 → 16.2.9
  - @testing-library/react: latest
  - @types/react, @types/react-dom: latest React 19 types
- **Breaking changes corregidos:**
  - `asset/[ticker]/page.tsx`: `params` prop → `useParams()` hook (Next.js 16)
  - `vitest.config.ts`: `esbuild: { jsx: "automatic" }` → `oxc: { jsx: { runtime: "automatic" } }` (Vitest 4 / Vite 8)
  - `tsconfig.json`: Next.js 16 auto-cambió `jsx: "preserve"` → `jsx: "react-jsx"`
  - `vitest.setup.ts`: eliminados `@ts-expect-error` innecesarios con tipos actualizados
  - `tsconfig.json`: excluidos `vitest.config.ts` y `vitest.setup.ts` del build check
- **CVEs:** 9 → 2 (residual postcss moderate dentro de Next.js, no accionable)
- **Tests:** 58 frontend + 65 backend + 1 xfailed — todos pasan
- **Deuda corregida:** home.test.tsx (F-005) reparado en sesión anterior

---

### 2026-07-02 — Deploy a producción (F-011+F-012+F-013) y hardening operativo

- **Tipo:** Operativo (no es feature — despliegue + fixes descubiertos en el proceso)
- **Contexto:** Producción (Vercel+Render) llevaba desde 2026-06-25 con una versión muy inicial, sin F-011/F-012/F-013 (164 ficheros, +16822/-3518 líneas nunca subidas)
- **Commits:** `ac7febf` (feat: F-011+F-012+F-013), `a0ce1e6` (fix: Suspense en /login)
- **Backend (Render):** auto-deploy Git funcionó correctamente, sin intervención manual
- **Frontend (Vercel):** auto-deploy Git **no disparó** — diagnosticado y resuelto con deploy manual vía `npx vercel --prod` desde raíz del repo (no desde `proyecto/src/frontend` — bug de ruta duplicada). Ver `decisions-log.md` 2026-07-02 para el procedimiento completo
- **Bugs reales encontrados y corregidos durante el despliegue:**
  1. `app/login/page.tsx` — `useSearchParams()` sin `<Suspense>` rompía el build de producción de Next.js 16 (no se manifestaba en `next dev` local)
  2. Índices de mercado (`^GSPC`/`^IXIC`/`^DJI`) sin datos — Finnhub free tier no los soporta; migrados a ETFs `SPY`/`QQQ`/`DIA` en 3 sitios (Dashboard, news, chat_service)
  3. `SUPABASE_JWT_SECRET` local mal configurado (contenía el `service_role` API key en vez del HMAC secret real) — usuario corrigió en Render, pendiente de verificación con login real
- **Root Directory Vercel:** configurado a `proyecto/src/frontend` (monorepo, no estaba explícito)
- **Seguridad:** escaneo manual de secretos en todo lo trackeado en git — limpio, ningún `.env` ni JWT completo commiteado
- **Consolidación de contexto:** `SESSION_LOG.md` reescrito por completo (estaba desactualizado desde 25/jun, describía un diseño ya reemplazado), `workspace_state.md` y `decisions-log.md` actualizados con 5 decisiones nuevas
- **Pendiente humano:** verificar login real en producción, reconectar auto-deploy Git de Vercel, proveer `ANTHROPIC_API_KEY`

---

### 2026-07-02 — F-014 agentic-chat (pipeline LARGE completo, misma sesión que el informe de optimización)

- **Feature:** F-014 — Chat agentic con tool use + streaming (proveedor LLM configurable)
- **Origen:** `docs/informe-optimizacion.md` §1.1-§1.2 (auditoría de optimización de esta sesión) + decisión humana de usar NVIDIA build.nvidia.com free tier
- **Clasificación:** LARGE (comportamiento nuevo, cambio de contrato API, servicio externo con credenciales, dependencia nueva)
- **Pipeline:** SDD+TDD completo — mini-GATE 0 (stack delta §5.2), GATE 1 (Spec 8 R-nnn), GATE 1.5 (plan 18 tests), Fase B en lotes cohesivos (L1-L4, rojo→verde), GATE 2. Todos aprobados 2026-07-02
- **Scope:** `services/llm_client.py` (SDK openai, base_url configurable, default NVIDIA NIM gpt-oss-120b, timeout 60s), `services/chat_tools.py` (6 tools solo lectura con validación de args), `chat_service.py` reescrito (bucle agentic streaming, heurísticas keywords eliminadas), `POST /chat/stream` SSE (contrato `/chat` intacto), `lib/chat-stream.ts` + página chat con render incremental e indicador de tool
- **Doble puerta:** reviewer PASS (2 Importantes corregidos en ciclo: timeout LLM, bug truncado JSON) + security PASS (0 críticos/altos; IDOR y prompt-injection cubiertos con tests; pydantic-settings parcheado 2.14.2 por GHSA)
- **Tests:** 83 backend (+18) + 66 frontend (+8) + `next build` limpio
- **Dependencias:** `-anthropic`, `+openai>=1.50.0`
- **Pendiente humano:** crear `LLM_API_KEY` gratis en build.nvidia.com y ponerla en `.env` local y Render; push + deploy (Render auto-despliega; Vercel deploy manual)

---

### 2026-07-01 a 2026-07-06 — F-012/F-013 cierre, deploys, hotfix auth, F-022 y 6 lotes SMALL post-F-022 (rotado desde workspace_state.md §3 el 2026-07-09)

- 2026-07-06 (6º lote, bug reportado por el humano): **"Failed to fetch" al añadir un activo duplicado**. Causa raíz: `portfolio_assets` tiene `UNIQUE(portfolio_id, symbol)` en BD; el INSERT lanzaba `IntegrityError` sin capturar, que el endpoint no traducía a `HTTPException` — una excepción no controlada en FastAPI/Starlette se sirve sin cabeceras CORS (`ServerErrorMiddleware` es más externo que `CORSMiddleware`), así que el navegador nunca ve el 500 real y `fetch()` falla con `TypeError: Failed to fetch`, ocultando el mensaje. Corregido en dos capas: (1) backend — `add_asset` captura `IntegrityError` → `ValueError("ASSET_ALREADY_EXISTS")` → endpoint devuelve 409 con mensaje accionable; (2) frontend, mejor aún — `AddAssetModal` recibe `existingSymbols` de la cartera actual y deshabilita/marca "En cartera" (con ✓ en los chips) cualquier activo ya poseído en la búsqueda, evitando el viaje al backend en el caso normal. 4 tests FE + 2 BE nuevos. 177 FE + 132 BE pass. ⚠️ Cambio backend → Render Manual Deploy.
- 2026-07-06 (5º lote, opción B confirmada por el humano sobre análisis previo): **Soporte cripto genérico en vez de allowlist**: `_is_crypto` en `asset_service.py` pasa de "¿está en CRYPTO_LABELS?" a patrón "¿termina en -USD y longitud 4-12?" — ahora cualquier ticker cripto que Yahoo reconozca funciona (precio, histórico, riesgo, gráfico vs benchmark) sin tocar código; `CRYPTO_LABELS` queda solo como diccionario de nombres bonitos (8 monedas), con fallback al propio símbolo. AddAssetModal: chips ampliados a 8 criptos + detección de ticker escrito a mano (regex `^[A-Z0-9]{2,10}-USD$`, ej: "DOT-USD") + filas de resultado con precio/variación (dato que la búsqueda ya devolvía y no se mostraba) + modal más ancho (`max-w-xl`). Confirmado que el buscador del modal y el del Topbar ya comparten el mismo endpoint/algoritmo — no había una "búsqueda mejor" que portar. 6 tests FE + 4 BE nuevos. 175 FE + 130 BE pass. ⚠️ Cambio backend → Render Manual Deploy.
- 2026-07-06 (4º lote, fix reportado por el humano): **`/portfolio?id=X` no seleccionaba la cartera del enlace** — al hacer clic en una card del dashboard, `PortfolioPage` ignoraba el query param `id` y siempre preseleccionaba la cartera `is_default` (o la primera). Causa: `loadPortfolios` nunca leía `useSearchParams()`. Corregido: se envuelve el componente en `<Suspense>` (patrón ya usado en `/login` para `useSearchParams` en Next 16 App Router) y `loadPortfolios` prioriza el `id` de la URL sobre `is_default`, con fallback si el id no existe. 2 tests nuevos (R-002.5/.6). 173 FE pass. Solo frontend — no requiere deploy de Render.
- 2026-07-06 (3er lote): **Resumen de cartera del dashboard transparente** (resuelve el gap de diseño conocido): (1) el análisis se recalcula SIEMPRE al cargar el dashboard — el sessionStorage queda solo como placeholder mientras carga; (2) la cabecera muestra "Métricas — {nombre de cartera}" + botón recalcular; (3) pesos por VALOR (current_price×qty), no por cantidad — mismo fix que holdingsForRisk; (4) **"Marcar como principal"** en /portfolio: backend `PortfolioUpdate.is_default` + `PORTFOLIO_UPDATE_FIELDS` + desmarcado atómico de las demás carteras del usuario; badge "Principal" en cabecera. 4 tests FE nuevos (dashboard-portfolio-summary) + 2 BE. 171 FE + 122 BE pass. ⚠️ Cambio backend → Render Manual Deploy.
- 2026-07-06 (2º lote): Mejoras de parametrización de carteras: (1) benchmark pasa de texto libre a selector SPY/QQQ/DIA (crear y editar cartera — editar ahora permite cambiar benchmark); (2) textos explicativos en toda la configuración (formulario crear, hints por pestaña Holdings/Riesgo/Stress/Rebalanceo, modal añadir activo); (3) **nuevo PerformanceChart**: evolución cartera vs benchmark a base 100 (recharts, periodos 6M/1A, alineación por fechas comunes para soportar cripto que cotiza fines de semana), en pestaña Holdings; (4) **fix backend cripto**: `_get_quote` enruta BTC/ETH/SOL-USD a `yahoo_quote` — antes los activos cripto en cartera mostraban precio "—" (Finnhub no los cotiza). Stub `ResizeObserver` en vitest.setup para recharts. 167 FE + 120 BE pass. ⚠️ El fix backend requiere deploy en Render (manual).
- 2026-07-06: Lote SMALL post-F-022 (3 incidencias del humano desde producción): (1) **scroll horizontal en todas las páginas** — `LayoutShell` sumaba `ml-64` + `w-full` → overflow fijo de 16rem; corregido con `min-w-0 flex-1`; (2) **cripto no descubrible en AddAssetModal** — Finnhub no devuelve tickers estilo Yahoo (BTC-USD/ETH-USD/SOL-USD, los únicos soportados); añadidos chips de acceso directo "Cripto:" + matching local en la búsqueda; (3) **rediseño PortfolioCards del dashboard** estilo Stitch: valor total, cambio 24h (via `batchAssets`), risk score 0-10 (HHI por valor) con barra de color, enlace "+ Nueva cartera". Tests R-008 ampliados a 6 (162 FE pass).
- 2026-07-05: **F-022 portfolio-workspace GATE 2 aprobado** y feature cerrada. 41 tests F-022 (3 archivos), 160 total FE pass. Reviewer PASS (bug peso corregido + API calls estabilizados). Security PASS (JWT, encodeURIComponent, MiFID disclaimers). Build+TSC limpios.
- 2026-07-04: Incidencias.md (6 mejoras UI reportadas por el humano) procesadas vía `classify_task.md`. Lote SMALL aplicado directo: (1) eliminado el enlace "Ajustes" del pie del Sidebar — redundante con el icono del Topbar; (2) sección "Mis datos (GDPR)" de ProfileView con explicaciones de los derechos RGPD (arts. 15/17/20); (3) banderas ES/GB como SVG inline en `/settings` — los emojis de bandera no renderizan en Windows. Registradas como features pending: F-015 profile-personal-data (DB-HEAVY), F-016 topbar-global-search, F-017 notifications-panel, F-018 i18n-language-switch. **Reparación de suite FE:** 14 tests estaban rotos de antes (el rediseño Stitch de login/signup cambió labels "Email"→"Correo electrónico" y retiró la pestaña magic link; el hotfix 07-03 cambió el interceptor 401 y el logout) — actualizados selectores y expectativas; R-004.2/.6 (magic link) quedan en `it.skip` como discrepancia UI↔spec documentada pendiente de decisión humana. Suite FE: 64 pass + 2 skip.
- 2026-07-03: Hotfix producción — `/user/me` devolvía "Token inválido o expirado" / 500 para usuarios reales. Tres bugs apilados corregidos (commits `6a5c39c`, `8c0dd42`, `2344373`): (1) `core/auth.py` verificaba JWT con HS256/legacy secret pero Supabase firma con JWT signing keys ES256 — ahora valida vía JWKS público con fallback HS256; (2) `DATABASE_URL`/`DATABASE_URL_SYNC` en Render apuntaban a la conexión directa de Supabase (IPv6-only, inalcanzable desde Render) — migrado a Session Pooler; (3) `UserProfileOut`/`UserPreferencesOut` rechazaban columnas `uuid.UUID` de Postgres con `ValidationError` — añadidos validadores de coerción a `str`. Ver `decisions-log.md` 2026-07-03 para el detalle completo del diagnóstico. Confirmado con login real: `GET /api/v1/user/me` → 200. También corregido `lib/api.ts`: `fetchApi` llamaba `supabase.auth.signOut()` en 401 causando `TypeError` visible como "Cannot read properties of undefined (reading 'signOut')".
- 2026-07-02: Deploy a producción de F-011+F-012+F-013 (commits `ac7febf`, `a0ce1e6`). Backend (Render) actualizado vía auto-deploy Git (funciona). Frontend (Vercel) desplegado manualmente vía `npx vercel --prod` porque el auto-deploy Git de Vercel no dispara — ver `decisions-log.md` 2026-07-02. Bug real encontrado y corregido en el proceso: `app/login/page.tsx` necesitaba `<Suspense>` alrededor de `useSearchParams()` (requisito Next.js 16 App Router, no detectado en local con `next dev`). Índices de mercado (`^GSPC/^IXIC/^DJI`) migrados a ETFs (`SPY/QQQ/DIA`) — Finnhub free tier no soporta índices nativos.
- 2026-07-01: F-013 upgrade-frontend-deps completada. Next 14→16.2.9, React 18→19.2.7, Vitest 1→4.1.9, eslint 8→10.6.0. CVEs 9→2 (residual postcss moderate). 58 FE + 65 BE tests pass.
- 2026-07-01: F-012 GATE 2 aprobado. Feature cerrada. Todos los aprendizajes promovidos.

---

### 2026-07-09 — F-017 a F-023 (archivo retroactivo de `current.md`, drift tras cambio de ruta del proyecto)

- **Contexto:** `progress/current.md` había quedado congelado en la sesión del F-017/F-021 (2026-07-05) mientras el trabajo real seguía avanzando en `master` sin registrarlo en la bitácora viva. El humano cambió la ruta local del proyecto y pidió ponerse al día; se detectó el drift comparando `git log` contra `workspace_state.md`/`features.json`.
- **Features cerradas en ese intervalo (ver `features.json` y la entrada «2026-07-01 a 2026-07-06» de este mismo fichero para el detalle por lote):** F-017 notifications-panel, F-018 i18n-language-switch, F-019 chat-model-selection, F-020 search-symbol-normalization, F-021 market-monitor-watchlist, F-022 portfolio-workspace — todas con doble puerta reviewer+security y GATE 2 aprobado.
- **F-023 full-i18n-extraction:** tarea manual (`sdd:false`, sin Gates ni tests dedicados) cerrada por confirmación explícita del humano el 2026-07-09 («de momento la F-23 está terminada, pero si añadimos más cosas será necesario incluirlas también»). 10 commits (`2745352`..`35283d3`) que extraen literales sueltos a `messages/en.json`/`es.json` en nav/Sidebar/FloatingAssistant, home, portfolio, news, lab, risk/compare/SearchBar, footer (`LayoutShell`) y `/settings`.
- **Aprendizaje operativo:** el feedback del humano sobre F-023 es una regla permanente, no solo un cierre puntual — se añadió a `rules/proyecto.md` («toda nueva UI debe añadir sus literales a los diccionarios i18n en el mismo commit») para que el pipeline no vuelva a acumular esta deuda.
- **Pendiente humano (sin cambios, ver `workspace_state.md` §4):** auto-deploy roto en Vercel/Render, `LLM_API_KEY`/`LLM_MODEL` en Render, Supabase Email Templates.
