# Sesión actual — AI Portfolio Analyzer

- **Feature en curso:** ninguna
- **Inicio sesión:** —
- **Agente activo:** orchestrator (idle)

## Plan
Sin feature activa. F-001 a F-014 done (F-014 agentic-chat cerrada 2026-07-02, ver `progress/history.md`). **Para activar el chat:** crear `LLM_API_KEY` gratis en build.nvidia.com → `.env` local y Render. Pendientes operativos en `workspace_state.md` §4. Candidatos siguientes: informe `docs/informe-optimizacion.md` (evaluación RAG §1.3, CI GitHub Actions §4.1, TTLs caché §2.2, dashboard con cartera del usuario §3.3).

## Bitácora

| Hora | Agente | Acción |
|---|---|---|
| 2026-07-03 | orchestrator | Hotfix producción: `/user/me` devolvía "Token inválido o expirado" / 500 tras el deploy de F-012. Diagnosticados y corregidos 3 bugs apilados: (1) verificación JWT en HS256 vs. tokens reales firmados ES256 (JWKS) — `core/auth.py`; (2) `DATABASE_URL` de Render apuntando a conexión directa IPv6 inalcanzable — migrado a Session Pooler; (3) `UserProfileOut`/`UserPreferencesOut` rechazaban `uuid.UUID` de Postgres — `schemas/user.py`. También: `signOut()` en interceptor 401 causaba TypeError en frontend. Commits `6a5c39c`, `8c0dd42`, `2344373`. Confirmado con login real → 200. Detalle: `.harness/memory/decisions-log.md` 2026-07-03. |

## Bloqueos
Ninguno. Ver `.harness/workspace_state.md` §4 para pendientes operativos (LLM_API_KEY, Vercel/Render auto-deploy, Supabase Email Templates).
