# Estado actual del espacio de trabajo

---

## 1. Objetivo general activo

AI Portfolio Analyzer — MVP. Implementar Frontend de autenticación Supabase (Fase A.2 según `AI_Portfolio_Analyzer_v1_6.md` Fix V-22) para cerrar la brecha entre el backend de auth ya operativo y la UI.

## 2. Clasificación de la tarea actual

- **task_classification:** LARGE
- **classification_reason:** Frontend de auth Supabase. Auth = LARGE obligatorio, comportamiento nuevo (signup/login/logout/perfil/onboarding), 7+ ficheros frontend, contrato nuevo (interceptor JWT en `lib/api.ts`, hook de sesión, rutas protegidas), datos personales (GDPR → `security_applies: true`), nuevas dependencias frontend `@supabase/supabase-js` y `@supabase/ssr` → mini-GATE 0 stack delta.

## 3. Estado de la tarea actual

- **Fase actual:** Cerrada
- **Subagente en curso:** ninguno
- **batching_mode:** Lotes cohesivos (Opción B aprobada 2026-06-30). Todos los lotes completados: ~~R-001~~, ~~L1~~, ~~L2~~, ~~L3~~, ~~L4~~. TDD por R-nnn TERMINADO.
- **code_auditor_verdict:** PASS — 14 refactors, 1 reversion, suite intacta (progress/refactor_auth_frontend.md)
- **reviewer_verdict:** PASS — 0 Bloqueantes, 5 Importantes, 6 Sugerencias (progress/review_auth_frontend.md)
- **tanda_b_scan:** PASS — baseline secretos limpio, audit deps N/A, SAST N/A
- **feature_id:** F-012 (auth-frontend) — pendiente de registrar en `features.json` tras confirmación
- **features_json_status:** done
- **spec_file:** proyecto/docs/specs/auth-frontend.md
- **rnn_active:** ninguno (TDD por R-nnn completado)
- **rnn_completed:** R-001, R-002, R-006, R-011, R-010a, R-010b, R-003, R-004, R-005, R-007, R-008, R-009 (11 R-nnn, 122 tests verdes)
- **gate_pending:** ninguno
- **security_auditor_verdict:** PASS — 0 Críticos, 0 Altos, 4 Medios (progress/security_auth_frontend.md)
- **loop_mode:** ninguno
- **strikes_count:** 0
- **Últimos cambios:**
  - 2026-07-02: Deploy a producción de F-011+F-012+F-013 (commits `ac7febf`, `a0ce1e6`). Backend (Render) actualizado vía auto-deploy Git (funciona). Frontend (Vercel) desplegado manualmente vía `npx vercel --prod` porque el auto-deploy Git de Vercel no dispara — ver `decisions-log.md` 2026-07-02. Bug real encontrado y corregido en el proceso: `app/login/page.tsx` necesitaba `<Suspense>` alrededor de `useSearchParams()` (requisito Next.js 16 App Router, no detectado en local con `next dev`). Índices de mercado (`^GSPC/^IXIC/^DJI`) migrados a ETFs (`SPY/QQQ/DIA`) — Finnhub free tier no soporta índices nativos.
  - 2026-07-01: F-013 upgrade-frontend-deps completada. Next 14→16.2.9, React 18→19.2.7, Vitest 1→4.1.9, eslint 8→10.6.0. CVEs 9→2 (residual postcss moderate). 58 FE + 65 BE tests pass.
  - 2026-07-01: F-012 GATE 2 aprobado. Feature cerrada. Todos los aprendizajes promovidos.
- **Aprendizajes pendientes:** ver 5 decisiones nuevas en `decisions-log.md` (2026-07-02) — ya promovidas, no requieren acción adicional.

## 4. Bloqueos / dudas para el humano

- **Ninguna feature de código bloqueada.** F-012 y F-013 cerradas. Lo que queda son verificaciones operativas de producción:
- **[SIN VERIFICAR] `SUPABASE_JWT_SECRET` en Render:** se detectó que el valor local era incorrecto (contenía el `service_role` API key en vez del HMAC JWT secret real — ver `decisions-log.md` 2026-07-02). El usuario dice haberlo corregido en Render pero **no se ha confirmado con un login real**. Si un futuro agente ve 401 en endpoints autenticados (`/api/v1/portfolios`, `/api/v1/user/me`) tras un login aparentemente correcto en `https://tfm-frontend-plum.vercel.app`, revisar esto primero.
- **[PENDIENTE] Vercel Git auto-deploy roto:** revisar Settings → Git en el dashboard de Vercel (`tfmbigschool/tfm-frontend`). Mientras no se arregle, cualquier cambio de frontend necesita deploy manual (`npx vercel --prod` desde la raíz del repo — ver `decisions-log.md` 2026-07-02 para el procedimiento exacto, incluye un bug de ruta duplicada si se ejecuta desde `proyecto/src/frontend`).
- **Pendiente operativo:** `ANTHROPIC_API_KEY` vacía en local y (probablemente) en Render — el chat IA no funciona sin ella, ni en local ni en producción.
- **Pendiente operativo:** Configurar Supabase Email Templates en dashboard Supabase (verificación de email del flujo §5.1).
- **Pendiente operativo:** `DATABASE_URL`/`DATABASE_URL_SYNC` local apunta a `localhost:5432` (para Docker, no levantado) — el backend local corre con "[lifespan] DB not available" en modo degradado. Producción (Render) sí usa la cadena de Supabase Postgres real.
- SEC-10 a SEC-13 (Informativos) del F-011 todavía en backlog menor.
- **Gap de diseño conocido (no bloqueante):** el Dashboard (`app/page.tsx`) solo muestra KPIs de cartera si hay un análisis en `sessionStorage` de la sesión de navegador actual — no carga automáticamente la cartera guardada (`is_default`) de un usuario autenticado vía API. Candidato a feature futura.
- **Limpieza local pendiente (no en git):** `_graphify_step8_cleanup.py` y `graphify-out/` en la raíz del repo son residuos de una herramienta de análisis de código ajena al proyecto — no están trackeados en git, seguros de borrar cuando el usuario confirme.
