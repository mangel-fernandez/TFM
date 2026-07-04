# Sesión actual — AI Portfolio Analyzer

- **Feature en curso:** F-015 profile-personal-data (Esperando GATE 1)
- **Inicio sesión:** 2026-07-04
- **Agente activo:** orchestrator

## Plan
Sin feature activa. F-001 a F-014 done. **Backlog nuevo (Incidencias.md 2026-07-04):** F-015 profile-personal-data (DB-HEAVY), F-016 topbar-global-search, F-017 notifications-panel, F-018 i18n — todas pending, a la espera de que el humano priorice cuál arranca el pipeline `feature-dev.md`. **Para activar el chat:** crear `LLM_API_KEY` gratis en build.nvidia.com → `.env` local y Render. Pendientes operativos en `workspace_state.md` §4. Otros candidatos: informe `docs/informe-optimizacion.md` (evaluación RAG §1.3, CI GitHub Actions §4.1, TTLs caché §2.2, dashboard con cartera del usuario §3.3).

## Bitácora

| Hora | Agente | Acción |
|---|---|---|
| 2026-07-04 | orchestrator | **Tarea RLS Supabase (DB-HEAVY pequeña, ruta fijada por el humano):** análisis + migración redactada para habilitar RLS en `market_data_cache`, `price_history`, `news_embeddings` (sin políticas, sin FORCE). Hallazgos: las 3 tablas no las usa ni backend ni frontend (esquema v1.6 sin consumidor; la caché de mercado real es en memoria); backend conecta con rol `postgres` (owner) → bypass RLS garantizado sin FORCE; riesgo actual = escritura/lectura arbitraria vía anon key. Entregable: `progress/db_rls_public_tables.md` (SQL, rollback, verificación pre/post). Decisión en `decisions-log.md`. ⏸️ Migración pendiente de aprobación humana. **[ACTUALIZADO]** El humano conectó el MCP de Supabase → verificación en vivo (rol `postgres` con `BYPASSRLS=true` + owner de las tablas; advisor marcaba también `news_articles`) → **migración `enable_rls_public_cache_tables` APLICADA sobre las 4 tablas**. Post: 4 ERROR del advisor resueltos (quedan INFO `rls_enabled_no_policy`, deseado), smoke prod OK (`/health`, `/news/recent` → 200). Detalle en `db_rls_public_tables.md` §5. |
| 2026-07-04 | orchestrator | Push a origin + deploy Vercel producción del lote SMALL (verificado: el HTML de producción ya no contiene el enlace Ajustes del sidebar). Tarea aparte creada para RLS de Supabase (market_data_cache, price_history, news_embeddings). **F-015 arrancada por orden del humano:** pre-acción + diseño BD (db_profile-personal-data.md, PASS) + Spec BDD con 6 R-nnn (docs/specs/profile-personal-data.md) → Esperando GATE 1. |
| 2026-07-04 | orchestrator | Incidencias.md (6 ítems) clasificadas. Lote SMALL aplicado: quitar "Ajustes" del Sidebar (redundante con Topbar); explicaciones RGPD (arts. 15/17/20) en la sección "Mis datos" de ProfileView; banderas SVG en Ajustes (los emojis 🇪🇸/🇬🇧 no renderizan en Windows). F-015..F-018 registradas pending en features.json. Además: reparada la suite FE (14 tests rotos por el rediseño Stitch de login/signup y el hotfix del 07-03) — selectores actualizados, R-006.4 y R-005.5 realineados al comportamiento vigente, R-004.2/.6 (magic link) en `skip` por discrepancia UI↔spec pendiente de decisión humana. Suite FE: 64 pass + 2 skip. |
| 2026-07-03 | orchestrator | Hotfix producción: `/user/me` devolvía "Token inválido o expirado" / 500 tras el deploy de F-012. Diagnosticados y corregidos 3 bugs apilados: (1) verificación JWT en HS256 vs. tokens reales firmados ES256 (JWKS) — `core/auth.py`; (2) `DATABASE_URL` de Render apuntando a conexión directa IPv6 inalcanzable — migrado a Session Pooler; (3) `UserProfileOut`/`UserPreferencesOut` rechazaban `uuid.UUID` de Postgres — `schemas/user.py`. También: `signOut()` en interceptor 401 causaba TypeError en frontend. Commits `6a5c39c`, `8c0dd42`, `2344373`. Confirmado con login real → 200. Detalle: `.harness/memory/decisions-log.md` 2026-07-03. |

## Bloqueos
Ninguno. Ver `.harness/workspace_state.md` §4 para pendientes operativos (LLM_API_KEY, Vercel/Render auto-deploy, Supabase Email Templates).
