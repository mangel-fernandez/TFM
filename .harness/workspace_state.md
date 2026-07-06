# Estado actual del espacio de trabajo

---

## 1. Objetivo general activo

AI Portfolio Analyzer — MVP en producción (F-001–F-022 done). F-022 portfolio-workspace cerrada 2026-07-05 — GATE 2 aprobado.

## 2. Clasificación de la tarea actual

- **task_classification:** —
- **classification_reason:** Sin tarea activa.

## 3. Estado de la tarea actual

- **Fase actual:** Idle
- **Subagente en curso:** —
- **feature_id:** —
- **features_json_status:** —
- **spec_file:** —
- **rnn_active:** —
- **rnn_completed:** —
- **gate_pending:** —
- **plan_pre_accion:** —
- **loop_mode:** ninguno
- **strikes_count:** 0
- **Últimos cambios:**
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
- **Aprendizajes pendientes:** ver 5 decisiones nuevas en `decisions-log.md` (2026-07-02) — ya promovidas, no requieren acción adicional.

## 4. Bloqueos / dudas para el humano

- **Ninguna feature de código bloqueada.** F-012 y F-013 cerradas. Lo que queda son verificaciones operativas de producción:
- **[RESUELTO 2026-07-03] `SUPABASE_JWT_SECRET`/auth en Render:** no era (solo) el valor del secreto — Supabase firma con ES256 (JWT signing keys), no HS256. Ver `decisions-log.md` 2026-07-03. Confirmado con login real: `GET /api/v1/user/me` → 200.
- **[RESUELTO 2026-07-03] `DATABASE_URL` en Render inalcanzable:** apuntaba a la conexión directa (IPv6-only); migrado a Session Pooler. Ver `decisions-log.md` 2026-07-03.
- **[NUEVO HALLAZGO 2026-07-03] Render tampoco auto-deploya de forma fiable:** durante el hotfix de hoy, varios `git push origin master` NO dispararon un deploy automático en Render (contradice la nota del 2026-07-02 de que "funciona") — hubo que lanzar manualmente "Manual Deploy → Deploy latest commit" tras cada commit para que el cambio se aplicara. Revisar Settings → Build & Deploy → Auto-Deploy en el dashboard de Render. Hasta confirmarlo, asumir que **cualquier cambio de backend necesita deploy manual**, igual que ya ocurre con Vercel.
- **[PENDIENTE] Vercel Git auto-deploy roto:** revisar Settings → Git en el dashboard de Vercel (`tfmbigschool/tfm-frontend`). Mientras no se arregle, cualquier cambio de frontend necesita deploy manual (`npx vercel --prod` desde la raíz del repo — ver `decisions-log.md` 2026-07-02 para el procedimiento exacto, incluye un bug de ruta duplicada si se ejecuta desde `proyecto/src/frontend`).
- **Pendiente operativo (resuelto en local 2026-07-04):** `LLM_API_KEY` en los dos `.env` locales y **verificada** con el ejemplo oficial de NVIDIA: `openai/gpt-oss-120b` responde OK (126 s en free tier bajo carga — latencias >2 min son normales, ver `pending-learnings.md`). `LLM_MODEL=openai/gpt-oss-120b` alineado en ambos `.env` (el backend tenía `20b` del template). **Falta para el chat en producción:** confirmar/añadir `LLM_API_KEY` y `LLM_MODEL` en el dashboard de Render (el humano indica que en prod ya funcionaba).
- **Pendiente operativo:** Configurar Supabase Email Templates en dashboard Supabase (verificación de email del flujo §5.1).
- **Pendiente operativo:** `DATABASE_URL`/`DATABASE_URL_SYNC` local (`proyecto/.env` y `proyecto/src/backend/.env`) siguen sin homogeneizar — `proyecto/.env` ya tiene la cadena real del Session Pooler (verificada funcionando 2026-07-03), pero `proyecto/src/backend/.env` seguía apuntando a `localhost:5432` a fecha de este hotfix. Confirmar cuál de los dos lee realmente el backend local antes de asumir que el modo degradado sigue activo.
- **[DEUDA ACEPTADA 2026-07-04, bloqueada por plan] Leaked password protection (WARN del advisor de Supabase):** el humano intentó activarla en Authentication → Attack Protection y Supabase devolvió "available on Pro Plans and up" — no activable en el plan Free del TFM. El WARN `auth_leaked_password_protection` del advisor queda como deuda aceptada; reevaluar solo si el proyecto pasa a plan Pro. Mitigación parcial existente: validación de contraseña mínima en el signup (F-012).
- SEC-10 a SEC-13 (Informativos) del F-011 todavía en backlog menor.
- **Gap de diseño conocido (no bloqueante):** el Dashboard (`app/page.tsx`) solo muestra KPIs de cartera si hay un análisis en `sessionStorage` de la sesión de navegador actual — no carga automáticamente la cartera guardada (`is_default`) de un usuario autenticado vía API. Candidato a feature futura.
- **Limpieza local pendiente (no en git):** `_graphify_step8_cleanup.py` y `graphify-out/` en la raíz del repo son residuos de una herramienta de análisis de código ajena al proyecto — no están trackeados en git, seguros de borrar cuando el usuario confirme.
