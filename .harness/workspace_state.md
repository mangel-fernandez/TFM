# Estado actual del espacio de trabajo

---

## 1. Objetivo general activo

AI Portfolio Analyzer — MVP en producción (F-001–F-025 registradas; F-024/F-025 pending, resto done incl. F-032). F-032 global-ai-widget registrada retroactivamente 2026-07-09 (bug pointer-events ya corregido y desplegado por el humano fuera de sesión).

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
  - 2026-07-09 (3ª parte): **F-032 global-ai-widget registrada retroactivamente.** Bug real reportado por el humano ("cerrar sesión no funciona", luego ampliado a +Nueva cartera/editar/borrar/añadir activo): un "pointer-events trap" — el wrapper `fixed z-50` de `FloatingAssistant` quedaba siempre montado en el DOM (oculto solo con opacity-0/scale-50) y su hitbox invisible capturaba clics del Topbar inferior (z-30). El humano ya lo había diagnosticado, corregido (`ec48f07`) y redesplegado a Vercel fuera de esta sesión; el orchestrator verificó el fix en el bundle de producción y barrió otros overlays (GlobalSearch, NotificationsPanel, RequireAuthModal, AddAssetModal) sin el mismo riesgo. `features.json` F-032 → done (sdd:true, sin Gates — mismo patrón que F-011). Spec reubicado a `docs/specs/global-ai-widget.md` (convención) y corregida una imprecisión ("sin Jest" → el proyecto usa Vitest; el problema real es que jsdom no detecta bugs de layout/pointer-events, solo un E2E real — refuerza F-025). Detalle en `progress/current.md`.
  - 2026-07-09 (2ª parte): **Lote de optimizaciones del análisis integral aplicado por orden humana** (sin CI/CD, decisión humana). Hallazgos corregidos: F-020 duplicada en features.json (+ check IDs únicos en verify.ps1/.sh); **verify paso 5 llevaba sin ejecutar ninguna suite** (regex + sintaxis bash en PS 5.1 — reescrito a ejecución directa pytest+vitest, ahora verde end-to-end); suite FE rota por la sesión F-023 fuera de pipeline (74 rojos → 0: mock global next-intl contra es.json real, mocks next/navigation, literales realineados, chat.test.tsx portado al FloatingAssistant). Backend: pool_pre_ping/pool_recycle, core/net.py (IP real tras proxy en rate limiting), flag db_auto_create, HSTS, logging, borrado código muerto (api/search.py + 3 scripts), requirements.lock.txt. Frontend: cookie locale 1 año, next.config sin standalone. Docs: stack-tecnico.md realineado por completo. Backlog: +F-024 i18n-phase-2, +F-025 e2e-smoke. Suites: BE 134+1 xfail, FE 178+2 skip, tsc/ruff limpios. Detalle en `progress/current.md`.
  - 2026-07-09: **F-023 full-i18n-extraction cerrada** (confirmación humana: «de momento la F-23 está terminada»). 10 commits ya en `master` (`2745352`..`35283d3`, sesión previa a esta): literales estáticos de navegación/Sidebar/FloatingAssistant, home (cards+MarketMonitor), portfolio (empty state+cabecera), news, lab, risk/compare/SearchBar, footer disclaimer (`LayoutShell`), formularios de `/settings` — todos con claves nuevas en `messages/en.json`/`messages/es.json`. Tarea manual (`sdd:false`), sin Gates ni tests dedicados. **Regla de dominio añadida** en `rules/proyecto.md`: toda nueva UI debe incluir sus literales en los diccionarios i18n desde el mismo commit, para no repetir esta deuda. `features.json` F-023 → done. Sesión anterior quedaba sin reflejar en `current.md`/`workspace_state.md` (drift detectado tras cambio de ruta del proyecto por el humano).
  - Historial anterior (2026-07-01 a 2026-07-06: 6 lotes SMALL post-F-022, GATE 2 de F-022, hotfixes de producción y deploys) rotado a `proyecto/progress/history.md` el 2026-07-09 — este fichero es de estado, no de historia.
- **Aprendizajes pendientes:** ninguno — el aprendizaje NIM (latencias free tier) promovido a `decisions-log.md` el 2026-07-09; `pending-learnings.md` limpio.

## 4. Bloqueos / dudas para el humano

- **Ninguna feature de código bloqueada.** Backlog pendiente: F-024 i18n-phase-2, F-025 e2e-smoke (registradas 2026-07-09, prioriza el humano). Verificaciones operativas de producción:
- **[NUEVO 2026-07-09, para el próximo deploy de backend]** Del lote de optimizaciones: (1) recomendable poner `DB_AUTO_CREATE=false` en Render (el lifespan ya no ejecutará DDL contra la BD real; el esquema se gestiona por migraciones) — con el default `true` el comportamiento es idéntico al actual; (2) verificar que el start command de Render lleva `--proxy-headers` o confiar en el nuevo helper `core/net.py` (rate limiting por IP real vía X-Forwarded-For, ya aplicado en código); (3) el pool de BD lleva ahora `pool_pre_ping` (menos fallos tras despertar del free tier).
- **[DECISIÓN HUMANA 2026-07-09] Sin CI/CD:** el humano descarta GitHub Actions por los límites de deploy del plan free de Render — los deploys siguen siendo manuales y controlados por él. La Tanda B queda como ejecución manual pre-GATE 2 (documentado en stack §2/§4).
- **[RESUELTO 2026-07-03] `SUPABASE_JWT_SECRET`/auth en Render:** no era (solo) el valor del secreto — Supabase firma con ES256 (JWT signing keys), no HS256. Ver `decisions-log.md` 2026-07-03. Confirmado con login real: `GET /api/v1/user/me` → 200.
- **[RESUELTO 2026-07-03] `DATABASE_URL` en Render inalcanzable:** apuntaba a la conexión directa (IPv6-only); migrado a Session Pooler. Ver `decisions-log.md` 2026-07-03.
- **[RESUELTO 2026-07-09] Render auto-deploy:** el humano habilitó Settings → Build & Deploy → Auto-Deploy = "On Commit" y quedó **verificado en vivo** con el push `bfd6822`: deploy automático completado en ~4 min 40 s, confirmado por la cabecera `Strict-Transport-Security` nueva en `/api/v1/health` (marcador exclusivo del código recién pusheado). Smoke post-deploy: health/market/news/chat-models/search → 200; `/portfolios` sin token → 401. **Los cambios de backend ya NO necesitan deploy manual.**
- **[SIGUE ROTO, pero ya no bloquea] Vercel Git auto-deploy:** la integración Git sigue sin repararse (no se ha vuelto a revisar Settings → Git). **Hallazgo grave 2026-07-09:** el último deploy manual documentado antes de hoy era del 2026-07-04 — F-017 a F-023 completas (incluida toda la UI de portfolio-workspace F-022) llevaban 5 días en `master` sin llegar a producción; el humano reportó como "bug" ("cerrar sesión no funciona", "+Nueva cartera no funciona") lo que en realidad era código nuevo nunca desplegado + un fix de cursor real. **Desplegado ahora** (`dpl_9VRBz7w6v41zTmrM7UFCQDY7waPw`, commit `11f30b8`) con el procedimiento ya documentado (`npx vercel --prod` desde la raíz del repo). **Aprendizaje operativo:** mientras el auto-deploy Git de Vercel siga roto, cada sesión de trabajo en frontend debe terminar con un `npx vercel --prod` explícito — no asumir que "ya se desplegó en algún momento".
- **[RESUELTO 2026-07-09] `LLM_API_KEY`/`LLM_MODEL` en Render:** confirmado por el humano que ya están configuradas en el dashboard de Render — el chat agentic (F-014) queda operativo en producción. Ya estaba resuelto en local desde 2026-07-04 (`openai/gpt-oss-120b` verificado con el ejemplo oficial de NVIDIA, 126 s en free tier bajo carga; ver `pending-learnings.md`).
- **Pendiente operativo:** Configurar Supabase Email Templates en dashboard Supabase (verificación de email del flujo §5.1).
- **Pendiente operativo:** `DATABASE_URL`/`DATABASE_URL_SYNC` local (`proyecto/.env` y `proyecto/src/backend/.env`) siguen sin homogeneizar — `proyecto/.env` ya tiene la cadena real del Session Pooler (verificada funcionando 2026-07-03), pero `proyecto/src/backend/.env` seguía apuntando a `localhost:5432` a fecha de este hotfix. Confirmar cuál de los dos lee realmente el backend local antes de asumir que el modo degradado sigue activo.
- **[DEUDA ACEPTADA 2026-07-04, bloqueada por plan] Leaked password protection (WARN del advisor de Supabase):** el humano intentó activarla en Authentication → Attack Protection y Supabase devolvió "available on Pro Plans and up" — no activable en el plan Free del TFM. El WARN `auth_leaked_password_protection` del advisor queda como deuda aceptada; reevaluar solo si el proyecto pasa a plan Pro. Mitigación parcial existente: validación de contraseña mínima en el signup (F-012).
- SEC-10 a SEC-13 (Informativos) del F-011 todavía en backlog menor.
- **Gap de diseño conocido (no bloqueante):** el Dashboard (`app/page.tsx`) solo muestra KPIs de cartera si hay un análisis en `sessionStorage` de la sesión de navegador actual — no carga automáticamente la cartera guardada (`is_default`) de un usuario autenticado vía API. Candidato a feature futura.
- **Limpieza local pendiente (no en git):** `_graphify_step8_cleanup.py` y `graphify-out/` en la raíz del repo son residuos de una herramienta de análisis de código ajena al proyecto — no están trackeados en git, seguros de borrar cuando el usuario confirme.
