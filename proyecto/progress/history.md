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
