# Review — F-014 agentic-chat

> Agente: reviewer · Veredicto según `emit_verdict.md`

## Veredicto: **PASS**

- **Bloqueantes:** 0
- **Importantes:** 2 (resueltos en el ciclo)
- **Sugerencias:** 2 (backlog)

## Hallazgos

| # | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| 1 | Importante | Cliente LLM sin timeout explícito (default SDK ~10 min — un cuelgue del proveedor retendría el stream y el worker) | ✅ Corregido: `timeout=60.0` en `llm_client._build_client` |
| 2 | Importante | Comilla suelta en el sufijo de truncado de `chat_tools._serialize` (rompía el JSON truncado) | ✅ Corregido en pase code-auditor |
| 3 | Sugerencia | `reply_parts` acumula texto de todas las iteraciones; si el modelo emite texto antes de pedir tools, la respuesta final concatena ambos. Comportamiento aceptable, revisar con uso real | Backlog |
| 4 | Sugerencia | 8 hallazgos ruff pre-existentes (imports sin uso en compare/news/portfolios/models, variable sin uso en wealth_service) — fuera del alcance F-014 | Backlog (candidato SMALL de limpieza) |

## Trazabilidad R-nnn (checklist `verify_traceability.md`)

- [x] Cada R-nnn de la Spec tiene test con su ID en el nombre (R-001–R-007 backend, R-008 frontend ×2 suites)
- [x] Cada "Entonces" tiene assert (18 tests backend + 8 frontend)
- [x] Suite completa verde: 83+1 xfail backend · 66 frontend · `next build` OK
- [x] Sin R-nnn huérfanos (8/8 cubiertos, ningún test sin escenario)

## Contrato

- `POST /chat` intacto (`{reply, is_guest}`) — verificado por test de regresión y por los 4 tests pre-existentes de `test_chat_enhanced.py`, que pasan sin cambios.
- `POST /chat/stream` nuevo, aditivo — sin ruptura para clientes desplegados.
