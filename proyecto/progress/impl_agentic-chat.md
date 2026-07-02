# Implementación — F-014 agentic-chat (acumulativo por R-nnn)

> Agente: developer · Spec: `docs/specs/agentic-chat.md`

## Ficheros nuevos

| Fichero | R-nnn | Contenido |
|---|---|---|
| `src/backend/services/llm_client.py` | R-001 | Factory `AsyncOpenAI` con base_url/modelo de settings (default NVIDIA NIM), `is_configured()`, timeout 60s, cache lru por (key, base_url) |
| `src/backend/services/chat_tools.py` | R-002, R-004 | Registro de 6 tools (5 públicas + `get_my_portfolio` solo auth). Validación de args del modelo (ticker regex, query 2-200, holdings 1-20). Executors solo lectura sobre servicios existentes. Serialización JSON truncada a 4000 chars. `get_my_portfolio` usa exclusivamente el user_id del JWT (args del modelo ignorados) y consulta quotes con `asyncio.gather` |
| `src/frontend/lib/chat-stream.ts` | R-008 | Cliente SSE con parser propio (buffer por `\n\n`, tolera eventos partidos entre chunks), interceptor JWT idéntico a `lib/api.ts` |

## Ficheros modificados

| Fichero | R-nnn | Cambio |
|---|---|---|
| `src/backend/core/config.py` | R-001 | `llm_api_key/llm_base_url/llm_model` (defaults NIM); retiradas `anthropic_*` |
| `src/backend/services/chat_service.py` | R-003, R-006, R-007 | **Reescrito**: bucle agentic streaming (`run_agent_stream`, máx 5 iteraciones + llamada final sin tools), `handle_chat` no-streaming sobre el mismo motor, modo degradado sin key. Eliminadas todas las heurísticas de keywords/regex (`_has_keywords`, `_find_ticker`, `_build_market_context`, `_build_news_context`). `_save_chat`/`_load_chat_history` conservados con logging (antes silenciaban errores) |
| `src/backend/api/chat.py` | R-005, R-006 | Nuevo `POST /chat/stream` (SSE: delta/tool/error/done, header anti-buffering). Guest limit y rate limit compartidos con `/chat`, que mantiene su contrato JSON |
| `src/backend/requirements.txt` | R-001 | `-anthropic`, `+openai>=1.50.0` |
| `src/backend/.env.template` | R-001 | `LLM_API_KEY/LLM_BASE_URL/LLM_MODEL` (con nota para usar Anthropic vía endpoint de compatibilidad) |
| `src/frontend/app/chat/page.tsx` | R-008 | Render incremental por deltas, indicador de tool activa, error conservando historial, fallback a `api.chatSend` si el stream falla por completo |
| `src/frontend/vitest.setup.ts` | — | Stub `scrollIntoView` (jsdom) |

## Decisiones de implementación

- El contrato SSE emite `done` solo si no hubo `error` (cierre limpio en fallo, según Spec R-005).
- Los ids de tool_calls se normalizan una vez (`call_{i}` si el proveedor no los envía).
- `pydantic-settings` 2.14.1 → 2.14.2 (GHSA detectado por pip-audit durante Tanda B; bump de parche dentro del rango de requirements).

## Verificación

- Backend: 83 passed + 1 xfailed. Frontend: 66 passed. `next build` limpio (14 rutas).
- ruff: 8 hallazgos, **todos pre-existentes** (ninguno en código F-014); el de `main.py` (import `NewsArticle` "unused") es falso positivo — import por efecto lateral para `create_all`.
