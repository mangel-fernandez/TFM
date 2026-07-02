# Plan de tests — F-014 agentic-chat (GATE 1.5)

> Agente: qa-engineer · Skill: `plan_test_mapping.md`
> Spec: `proyecto/docs/specs/agentic-chat.md` (aprobada GATE 1 — 2026-07-02)
> **No se escriben tests aún** — este es el mapa Spec → tests para aprobación.

## Convenciones

- Backend: pytest + pytest-asyncio en `proyecto/tests/backend/test_agentic_chat.py`. El proveedor LLM se **mockea siempre** (nunca llamadas de red reales a NVIDIA en tests) con un stub de `AsyncOpenAI` que devuelve tool calls/deltas programados.
- Frontend: Vitest + Testing Library en `proyecto/tests/frontend/`. El stream SSE se mockea con `ReadableStream` sintético.
- Cada test lleva el `R-nnn` en el nombre. Un assert por cada "Entonces".

## Mapa R-nnn → tests

| R-nnn | Test | Archivo | Asserts previstos | Fallo esperado en rojo |
|---|---|---|---|---|
| R-001 | `test_r001_llm_client_uses_env_config` | `tests/backend/test_agentic_chat.py` | base_url y model del cliente == env vars; `chat_service` no importa `anthropic` | `ImportError` (`services.llm_client` no existe) |
| R-001 | `test_r001_llm_client_defaults_to_nvidia_nim` | ídem | base_url default == `https://integrate.api.nvidia.com/v1`; model default == `openai/gpt-oss-120b` | `ImportError` |
| R-002 | `test_r002_tool_registry_contents_guest` | ídem | lista de tools == las 5 públicas (sin `get_my_portfolio`); cada schema tiene `name`, `description`, `parameters` válidos | `ImportError` (`services.chat_tools` no existe) |
| R-002 | `test_r002_tool_registry_contents_authenticated` | ídem | con user_id: lista incluye `get_my_portfolio` (6 tools) | `ImportError` |
| R-003 | `test_r003_agent_loop_executes_tool_and_replies` | ídem | con LLM mockeado (1 tool call → respuesta): la tool se ejecutó con args correctos; la respuesta final contiene el texto del modelo | `AttributeError` (`run_agent_stream` no existe) |
| R-003 | `test_r003_tool_error_returned_to_model_not_raised` | ídem | executor que lanza → el mensaje `role:"tool"` reinyectado contiene error descriptivo; no se propaga excepción | `AttributeError` |
| R-003 | `test_r003_iteration_limit_forces_final_answer` | ídem | mock que siempre pide tools: ≤5 iteraciones con tools + 1 llamada final sin tools; hay respuesta de texto | `AttributeError` |
| R-004 | `test_r004_get_my_portfolio_uses_jwt_user_id_only` | ídem | executor consulta BD con el user_id del contexto, ignorando cualquier arg del modelo; devuelve posiciones | `KeyError`/`AttributeError` |
| R-004 | `test_r004_guest_cannot_invoke_my_portfolio` | ídem | tool call a `get_my_portfolio` sin user_id → resultado de error "no disponible", sin query a BD | `AttributeError` |
| R-005 | `test_r005_stream_endpoint_emits_sse_events` | ídem | `POST /chat/stream` → content-type `text/event-stream`; secuencia contiene `event: delta` y termina en `event: done` con `is_guest` | `404` (endpoint no existe) |
| R-005 | `test_r005_legacy_chat_endpoint_unchanged_contract` | ídem | `POST /chat` → JSON `{reply, is_guest}` (motor nuevo, contrato viejo) | `AssertionError` |
| R-005 | `test_r005_provider_error_emits_error_event` | ídem | mock que lanza 429 → stream contiene `event: error` con mensaje amigable; sin stacktrace ni key en el cuerpo | `AssertionError` |
| R-006 | `test_r006_guest_limit_applies_to_stream` | ídem | 11º mensaje guest a `/chat/stream` → 429 antes de invocar LLM (mock no llamado) | `AssertionError` |
| R-006 | `test_r006_history_persisted_after_stream` | ídem | tras stream completo con user auth: 2 inserts en `chat_history` (user + assistant) | `AssertionError` |
| R-006 | `test_r006_message_too_long_422` | ídem | mensaje de 2001 chars → 422 en ambos endpoints | ya podría pasar en `/chat` (regresión guard); rojo en `/chat/stream` (404) |
| R-007 | `test_r007_degraded_mode_without_api_key` | ídem | sin `LLM_API_KEY`: respuesta contiene aviso de no-configurado; el mock del proveedor no recibe llamadas; sin tools ejecutadas | `AssertionError` |
| R-008 | `chat-stream.test.ts` — `R-008 parses deltas incrementally` | `tests/frontend/lib/chat-stream.test.ts` | parser SSE: 3 deltas → 3 callbacks `onDelta` con texto acumulable; `onDone` con `is_guest` | módulo `chatStream` no existe |
| R-008 | `chat.test.tsx` — `R-008 renders incremental text and tool indicator` | `tests/frontend/app/chat.test.tsx` | mensaje del asistente crece con cada delta; `event: tool` muestra indicador con label; `event: error` muestra error conservando historial | fallo de render/`TypeError` |

**Total:** 18 tests (16 backend + 2 suites frontend con ~6 asserts).

## Fixtures / helpers necesarios

- `FakeLLM`: stub de `AsyncOpenAI.chat.completions.create` programable por escenario (lista de "turnos": tool_calls o deltas de texto). Reutilizable en todos los tests backend.
- `client_with_db` / `client_without_db`: TestClient FastAPI con override de `get_session` (patrón ya usado en `test_chat_enhanced.py`).
- Override de settings (`LLM_API_KEY` presente/ausente) vía `get_settings.cache_clear()` + monkeypatch env (patrón existente).
- Frontend: `makeSSEStream(events)` — helper que construye un `Response` con `ReadableStream` que emite los eventos SSE dados.

## Ambigüedades detectadas

Ninguna bloqueante. Una decisión menor tomada por QA (documentada, no requiere re-Spec): el guard de regresión de `max_length` en `/chat` ya existe — se extiende el test a `/chat/stream` para cubrir el "Entonces" de R-006.

## Pregunta al humano (GATE 1.5)

¿Apruebas este plan de tests? (sí / no / matizar)
