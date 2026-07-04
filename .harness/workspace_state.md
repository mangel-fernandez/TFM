# Estado actual del espacio de trabajo

---

## 1. Objetivo general activo

AI Portfolio Analyzer — MVP en producción (F-001–F-014 done). Nueva feature activa: **F-015 profile-personal-data** — registrar nombre, apellidos y fecha de nacimiento en Mi perfil (migración `user_profiles` + API + formulario). Origen: Incidencias.md #2 (2026-07-04) + orden de arranque del humano («puedes empezar por orden»).

## 2. Clasificación de la tarea actual

- **task_classification:** LARGE (DB-HEAVY)
- **classification_reason:** Nuevas columnas en `user_profiles` (migración) → database-reviewer en Fase A; cambio de contrato API (`/user/me`, `/user/profile`, `/user/export`); datos personales (PII) → `security_applies: true`. Multi-módulo backend+frontend.

## 3. Estado de la tarea actual

- **Fase actual:** **F-019 CERRADA** — GATE 2 aprobado 2026-07-04. Migración aplicada vía MCP y verificada; Render auto-deploy OK (`GET /chat/models` en prod sirve los 6 modelos, default `gpt-oss-20b`); Vercel READY; smoke prod OK. Sin feature activa. (F-015 también cerrada hoy.)
- **Subagente en curso:** ninguno
- **batching_mode:** Lotes cohesivos previstos (precedente F-012/F-015): L1 (R-001+R-002), L2 (R-003+R-004), L3 (R-005), L4 (R-006) — confirmar en GATE 1.5
- **feature_id:** F-019 (chat-model-selection)
- **features_json_status:** done (gate2_approved 2026-07-04)
- **spec_file:** proyecto/docs/specs/model-selection.md (6 R-nnn, GATE 1 aprobado 2026-07-04; diseño BD integrado desde progress/db_model-selection.md — database-reviewer PASS diseño; catálogo de 6 modelos verificado en vivo con tool calling)
- **rnn_active:** ninguno
- **rnn_completed:** R-001, R-002, R-003, R-004, R-005, R-006 (17 tests nuevos: 12 BE + 5 FE)
- **reviewer_verdict:** PASS — 0 Bloqueantes, 0 Importantes, 3 Sugerencias (progress/review_model-selection.md)
- **security_auditor_verdict:** PASS — 0 Críticos, 0 Altos, 0 Medios, 2 Informativos (progress/security_model-selection.md)
- **tanda_b_scan:** PASS — verify_security.py limpio, sin dependencias nuevas; tsc --noEmit limpio
- **gate_pending:** ninguno
- **pendiente_deploy:** [HECHO 2026-07-04] migración `add_llm_model_to_user_preferences` aplicada vía MCP (verificada: varchar(120) nullable); Render auto-deploy sirvió `GET /chat/models` con default `gpt-oss-20b` (LLM_MODEL ya estaba correcto en Render, sin cambios de env); Vercel `dpl_5LYbZQuaLUeZRiVP5E9pKAfNsL5d` READY; advisor sin hallazgos nuevos.
- **plan_tests:** proyecto/progress/plan_model-selection.md (17 tests: 12 BE + 5 FE)
- **plan_pre_accion:** proyecto/progress/pre_action_model-selection.md
- **loop_mode:** ninguno
- **strikes_count:** 0
- **Últimos cambios:**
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
