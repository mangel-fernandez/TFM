# Estado actual del espacio de trabajo

---

## 1. Objetivo general activo

AI Portfolio Analyzer — MVP en producción (F-001–F-013 done). Nueva feature activa: **F-014 agentic-chat** — migrar el chat de heurísticas de keywords a tool use nativo del LLM con streaming SSE, sobre cliente LLM agnóstico de proveedor (por defecto NVIDIA NIM `gpt-oss-120b`, gratuito). Origen: informe de optimización 2026-07-02 (`proyecto/docs/informe-optimizacion.md` §1.1-§1.2) + decisión del humano.

## 2. Clasificación de la tarea actual

- **task_classification:** LARGE
- **classification_reason:** Comportamiento nuevo (chat agentic + streaming), cambio de contrato API (`/chat` → SSE), integración con servicio externo con credenciales (NVIDIA NIM → `security_applies: true`), nueva dependencia mayor (SDK `openai`) → mini-GATE 0 stack delta. Multi-módulo backend+frontend.

## 3. Estado de la tarea actual

- **Fase actual:** Cerrada (GATE 2 aprobado 2026-07-02)
- **Subagente en curso:** ninguno
- **batching_mode:** Lotes cohesivos (precedente F-012): L1 (R-001+R-002), L2 (R-003+R-004+R-007), L3 (R-005+R-006), L4 (R-008) — todos rojo→verde
- **feature_id:** F-014 (agentic-chat)
- **features_json_status:** awaiting_gate_2
- **spec_file:** proyecto/docs/specs/agentic-chat.md (8 R-nnn, GATE 1 aprobado 2026-07-02; GATE 1.5 aprobado 2026-07-02)
- **rnn_active:** ninguno
- **rnn_completed:** R-001, R-002, R-003, R-004, R-005, R-006, R-007, R-008 (26 tests nuevos: 18 BE + 8 FE)
- **reviewer_verdict:** PASS — 0 Bloqueantes, 2 Importantes corregidos, 2 Sugerencias (progress/review_agentic-chat.md)
- **security_auditor_verdict:** PASS — 0 Críticos, 0 Altos, 2 Medios documentados (progress/security_agentic-chat.md)
- **tanda_b_scan:** PASS — baseline secretos limpio; pip-audit: openai limpio, pydantic-settings parcheado 2.14.2
- **gate_pending:** 2
- **plan_pre_accion:** proyecto/progress/pre_action_agentic-chat.md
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
- **Pendiente operativo:** `LLM_API_KEY` vacía en local y en Render — el chat agentic (F-014) no funciona sin ella. Se crea gratis en https://build.nvidia.com (la antigua `ANTHROPIC_API_KEY` fue retirada en F-014 y ya no se usa).
- **Pendiente operativo:** Configurar Supabase Email Templates en dashboard Supabase (verificación de email del flujo §5.1).
- **Pendiente operativo:** `DATABASE_URL`/`DATABASE_URL_SYNC` local apunta a `localhost:5432` (para Docker, no levantado) — el backend local corre con "[lifespan] DB not available" en modo degradado. Producción (Render) sí usa la cadena de Supabase Postgres real.
- SEC-10 a SEC-13 (Informativos) del F-011 todavía en backlog menor.
- **Gap de diseño conocido (no bloqueante):** el Dashboard (`app/page.tsx`) solo muestra KPIs de cartera si hay un análisis en `sessionStorage` de la sesión de navegador actual — no carga automáticamente la cartera guardada (`is_default`) de un usuario autenticado vía API. Candidato a feature futura.
- **Limpieza local pendiente (no en git):** `_graphify_step8_cleanup.py` y `graphify-out/` en la raíz del repo son residuos de una herramienta de análisis de código ajena al proyecto — no están trackeados en git, seguros de borrar cuando el usuario confirme.
