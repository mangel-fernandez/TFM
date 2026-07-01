# Plan pre-acción — F-012 auth-frontend

> Agente: orchestrator · Skill: `pre_action_protocol.md`
> Plantilla: `templates/proyecto/pre-action-plan.md.template`
> Destino: `proyecto/progress/pre_action_auth_frontend.md`
> Fecha: 2026-06-30
> **STOP** — esperar confirmación humana antes de ejecutar.

## Clasificación

- **task_classification:** LARGE
- **Justificación:** Auth = LARGE obligatorio (`classify_task.md` regla 4 + tabla §1 "Auth, pagos, datos sensibles → Siempre LARGE"). Comportamiento nuevo (signup/login/logout/perfil/onboarding/CTAs contextuales), 7+ ficheros frontend afectados, contrato nuevo (interceptor JWT, hook de sesión, rutas protegidas), datos personales (GDPR), nuevas dependencias frontend → mini-GATE 0 stack delta.

## Diagnóstico

- **Fase actual workspace_state:** Cerrada → arrancando F-012
- **Feature activa:** F-011 cerrada (GATE 2 PASS 2026-06-30); F-012 será la siguiente
- **Gates pendientes:** mini-GATE 0 (stack delta), GATE 1 (Spec), GATE 2 (implementación)
- **Estado backend de auth:** ✅ operativo y auditado (F-011 §3 — `core/auth.py` con `get_current_user`/`get_optional_user`, RLS activo en `portfolios`/`portfolio_assets`/`alerts`/`chat_history`)
- **Estado frontend de auth:** ❌ inexistente — botón "Iniciar sesión" en `app/layout.tsx` es `<button>` sin `onClick`; no hay `lib/supabase.ts`, no hay `/login`, `/signup`, ni hook de sesión
- **Backend GDPR pendiente Fase A.1:** `DELETE /api/user/account` y `GET /api/user/export` no existen — decisión a tomar en GATE 1 (¿incluir en F-012 o diferir a F-013?)

## Stack delta — dependencias nuevas (requiere mini-GATE 0)

| Dependencia | Versión | Justificación |
|---|---|---|
| `@supabase/supabase-js` | ^2.45+ | Cliente JS oficial Supabase Auth (signUp, signInWithPassword, signInWithOtp, signOut, onAuthStateChange) |
| `@supabase/ssr` | ^0.5+ | Helpers Supabase para Next.js App Router (server/client/middleware) — manejo correcto de cookies SSR |

`stack-tecnico.md §1.1` y §2 deben actualizarse antes de Fase A. Esto activa `tech-analyst.md` + mini-GATE 0.

## Plan propuesto (pipeline `feature-dev.md`)

1. **Confirmación humana del plan** (este STOP).
2. **Mini-Pre-Fase — Stack delta** (`tech-analyst.md`): actualizar `stack-tecnico.md` §1.1 (patrones frontend) y §2 (comando `npm install @supabase/supabase-js @supabase/ssr`). Verificar `npm install` y `npm run build`.
   🛑 **Mini-GATE 0:** *"¿Apruebas el delta de stack?"*
3. **Fase A — Especificación:**
   - `spec-architect.md` → Spec BDD en `proyecto/docs/specs/auth-frontend.md` con `R-nnn` previstos (abajo).
   - `frontend-designer.md` → `proyecto/progress/design_frontend_auth.md` con árbol de componentes (`Sidebar` ya client; `Topbar` requiere extracción a `components/Topbar.tsx` para usar hook de sesión), props, estados UI (loading/error/success), data flow (cliente Supabase ↔ contexto ↔ páginas ↔ `lib/api.ts`).
   - `spec-architect.md` integra "Diseño frontend" en la Spec.
   🛑 **GATE 1:** *"¿Apruebas la Spec + diseño frontend?"* — esperar respuesta humana sobre alcance GDPR backend.
4. **Fase B — TDD por R-nnn** (sin intervención humana intermedia):
   - Por cada `R-nnn`: `qa-engineer.md` (rojo Vitest + React Testing Library) → `developer.md` (verde).
   - `code-auditor.md` refactor global.
5. **Doble puerta:**
   - `reviewer.md` → PASS (sub-ciclo 12b si FAIL).
   - `security_scan.md` (12c — Tanda B manual N/A según `stack-tecnico.md §2`).
   - `security_applies: true` (obligatorio por auth + datos personales GDPR).
   - `security-auditor.md` → PASS (sub-ciclo 13b si FAIL).
6. `verify_traceability.md` + verify CHECKPOINTS C1–C6.
   🛑 **GATE 2:** *"¿Apruebas la implementación final?"*
7. **Fase C — Cierre:** `docs-writer.md` (post-impl si aplica), promoción de aprendizajes, entrada en `progress/history.md`, F-012 → `done`.

### Gates que se alcanzarán

- [x] Pre-action STOP (este documento)
- [ ] mini-GATE 0 (stack delta)
- [ ] GATE 1 (Spec + diseño frontend)
- [ ] GATE 2 (implementación final)

### R-nnn previstos (a confirmar en Spec por `spec-architect`)

| ID | Escenario | Alcance |
|---|---|---|
| R-001 | Cliente Supabase frontend operativo | `lib/supabase.ts` con `createBrowserClient` (env vars `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) |
| R-002 | Hook/Context de sesión | `lib/auth-context.tsx` con `useAuth()`, `signIn`, `signUp`, `signInWithOtp`, `signOut`, suscripción `onAuthStateChange` |
| R-003 | Página `/signup` con validación + GDPR | Email + contraseña (≥8 chars, mayúscula, número), checkbox política privacidad obligatorio, redirección post-signup a verificación email |
| R-004 | Página `/login` (email/password + magic link) | Dos métodos de auth, redirección a página original tras éxito, mensajes de error claros |
| R-005 | Topbar reactivo a sesión | Extraer `Topbar.tsx` a client component; mostrar "Iniciar sesión" (link → `/login`) si guest, avatar + menú con "Perfil" / "Cerrar sesión" si auth |
| R-006 | Interceptor JWT en `lib/api.ts` | Adjuntar `Authorization: Bearer <jwt>` cuando hay sesión, refrescar token automáticamente antes de expirar |
| R-007 | Onboarding 3 pasos post-registro | `/onboarding` (divisa, perfil riesgo, importar cartera opcional) — guardar en `user_preferences` + `user_profiles` vía endpoints existentes |
| R-008 | Página de perfil + signOut | `/profile` con datos básicos del usuario, botón cerrar sesión |
| R-009 | CTA contextuales §2.4 + rutas protegidas | Botón "Guardar cartera" → modal login si guest; redirección a `/login` si guest accede a `/portfolio` (guardar), `/lab`, exportar PDF |
| R-010 | (opcional, decisión GATE 1) Endpoints GDPR backend | `DELETE /api/user/account`, `GET /api/user/export` — solo si humano confirma incluirlos en F-012 |

## Riesgos identificados

| Riesgo | Mitigación |
|---|---|
| `RootLayout` actualmente Server Component — añadir contexto cliente puede romperlo | Extraer `<AuthProvider>` a `components/Providers.tsx` (`"use client"`) y envolver `{children}` en `layout.tsx` sin convertirlo en client |
| Refresh de token expirado durante una request en curso | `@supabase/ssr` lo gestiona; interceptor en `lib/api.ts` debe usar `await supabase.auth.getSession()` antes de cada request |
| Tests E2E requieren mock de Supabase | Vitest + `@supabase/supabase-js` mock con MSW o stub local — el `qa-engineer` decide en R-001 |
| Verificación de email en Supabase Free puede no enviar correos sin SMTP propio | Documentar limitación; en local usar "Disable email confirmation" temporalmente, en prod configurar SMTP |
| Botón "Iniciar sesión" actual en `layout.tsx` (Server Component) — debe pasar a `Topbar` client | Forma natural: extraer `Topbar.tsx` ya planeada en R-005 |
| GDPR — exposición de claves Supabase en cliente | `NEXT_PUBLIC_SUPABASE_ANON_KEY` es pública por diseño; RLS protege los datos. Documentar en security review |

## Skills que aplicará cada fase

- **Pre-Fase 0 (mini):** `analyze_stack.md` (tech-analyst), `gate_checkpoint.md` (mini-GATE 0)
- **Fase A:** `write_spec_bdd.md` (spec-architect), `frontend_design.md` (frontend-designer), `gate_checkpoint.md` (GATE 1)
- **Fase B:** `derive_tests_from_spec.md` (qa-engineer), `implement_to_pass.md` + `loop_cycle.md` (developer), `escalate_scope.md` (si excede R-nnn), `minimal_refactor.md` (code-auditor)
- **Doble puerta:** `emit_verdict.md` (reviewer), `security_scan.md` (Tanda B), `security_review.md` (security-auditor)
- **Validación:** `verify_traceability.md`, `project_ops.md` (verify CHECKPOINTS)
- **Cierre:** `write_technical_docs.md` (docs-writer), `capture_learning.md`, `track_metrics.md`

## Confirmación humana (2026-06-30)

**Plan confirmado.** Decisiones cerradas para la Spec en Fase A:

1. **Alcance GDPR (R-010):** ✅ **INCLUIR** `DELETE /api/user/account` y `GET /api/user/export` en F-012. Justificación humana: *"aunque es TFM solicitan aplicacion real y que aporte valor"*. Captura en `pending-learnings.md` (2026-06-30 — TFM debe ser aplicación real).
2. **Métodos de auth:** ✅ **AMBOS** — email/contraseña + magic link (lo pide §3.1 documento de requisitos).
3. **Onboarding (R-007):** ✅ **3 pasos** (divisa → perfil de riesgo → importar cartera) **con botón "Saltar"** en cada paso.

## Siguiente acción

Invocar `tech-analyst.md` con el delta de stack (`@supabase/supabase-js` + `@supabase/ssr`) para actualizar `stack-tecnico.md` §1.1 y §2 → mini-GATE 0.
