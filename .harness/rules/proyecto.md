# Reglas específicas del proyecto

> Constraints del dominio en `proyecto/`. Se carga después de `rules/global.md`.

## Capa operativa (backlog y trazas)

| Regla | Razón |
|---|---|
| `features.json` y `workspace_state.md` deben estar sincronizados | Evita drift entre backlog y pipeline harness |
| Máximo una feature `in_progress` si `one_feature_at_a_time` | Foco TDD por `R-nnn` |
| Informes de subagentes en `proyecto/progress/`, no solo en chat | Anti-teléfono; evidencia versionada |
| `infra/verify` antes de GATE 2 y cierre de sesión | Verificación ejecutable (`project_ops.md`) |
| `CHECKPOINTS.md` C1–C6 antes de GATE 2 | Criterios objetivos de cierre |

Mapa completo: `proyecto/README.md`

## Reglas específicas de dominio

| Regla | Razón |
|---|---|
| Backend desplegado en Render (free tier) — se duerme tras 15 min de inactividad | Hosting gratuito; primer request tras sueño tarda ~30s. Mitigado con retry wrapper en frontend |
| Frontend desplegado en Vercel (free tier) — build minutes limitados a 6000/mes | Hosting gratuito con SSR |
| CORS_ORIGINS configurable vía env var con lista explícita de orígenes | Seguridad: permitir solo orígenes conocidos (localhost + Vercel) |
| yfinance requiere curl_cffi para evitar bloqueo de Yahoo Finance en Render | Yahoo bloquea requests desde IPs de cloud; curl_cffi usa Chrome TLS fingerprinting |
| Conexión a Supabase vía variables de entorno (SUPABASE_URL, SUPABASE_KEY) | Sin hardcodeo de credenciales; configurado en dashboard de Render |
| Chat IA con Claude requiere ANTHROPIC_API_KEY configurada en Render | No disponible actualmente — el humano debe proporcionarla |
| Toda nueva UI (páginas/componentes) debe añadir sus literales a `messages/en.json` y `messages/es.json` (next-intl) en el mismo commit — no dejar texto hardcodeado para una pasada de i18n posterior | F-023 (2026-07-09) cerró la deuda de literales sueltos acumulada desde F-018; evitar que vuelva a acumularse |

## Excepciones a reglas globales

*Si alguna regla global no aplica, documentar aquí con justificación.*

---

*Última actualización: 2026-07-09 (regla i18n añadida tras cierre de F-023)*
