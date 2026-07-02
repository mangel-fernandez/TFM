# QA — F-014 agentic-chat (acumulativo por R-nnn)

> Agente: qa-engineer · Spec: `docs/specs/agentic-chat.md` · Plan: `plan_agentic-chat.md` (GATE 1.5 aprobado)

## Lotes cohesivos ejecutados (rojo confirmado antes de cada implementación)

| Lote | R-nnn | Tests | Rojo confirmado | Verde |
|---|---|---|---|---|
| L1 | R-001, R-002 | 5 (backend) | ✅ ModuleNotFoundError | ✅ |
| L2 | R-003, R-004, R-007 | 6 (backend) | ✅ ModuleNotFoundError/AttributeError | ✅ |
| L3 | R-005, R-006 | 7 (backend) | ✅ 404 endpoint inexistente | ✅ |
| L4 | R-008 | 8 (frontend, 2 suites) | ✅ módulo inexistente + fallos de render | ✅ |

## Ficheros de test

- `tests/backend/test_agentic_chat.py` — 18 tests. Fixtures: `FakeLLM` (stub AsyncOpenAI programable por turnos, registra llamadas), `FakeDB` (cola de resultados, registra SQL+params), `_agent()` (context manager de patches). **El proveedor LLM nunca se llama por red.**
- `tests/frontend/lib/chat-stream.test.ts` — 4 tests (parser SSE: deltas, chunks partidos, error, Bearer).
- `tests/frontend/app/chat.test.tsx` — 4 tests (render incremental, indicador tool, error conservando historial, fallback no-streaming).

## Desviaciones del plan

- El plan estimaba 16 tests backend; fueron 18 (añadidos `test_r001_is_configured_reflects_api_key` y `test_r005_stream_endpoint_error_event_no_done` para cubrir "Entonces" adicionales).
- `vitest.setup.ts`: stub de `Element.prototype.scrollIntoView` (jsdom no lo implementa; la página de chat lo usa para auto-scroll).

## Estado final

Suite completa: **83 backend + 1 xfail** y **66 frontend** — todo verde. Sin R-nnn huérfanos.
