# Plan de tests — F-019 chat-model-selection (GATE 1.5)

> Agente: qa-engineer (plan) · Fecha: 2026-07-04 · GATE 1 aprobado 2026-07-04 («aprobado»)
> Convención: `test_R_<id>_<sub>_<descripcion>` · Lotes cohesivos: L1 (R-001+R-002), L2 (R-003+R-004), L3 (R-005), L4 (R-006)

## Backend — `tests/backend/api/test_model_selection.py` (12 tests)

| ID | Descripción | Rojo esperado |
|---|---|---|
| R-001.1 | El modelo SQLAlchemy `UserPreferences` expone la columna `llm_model` | AttributeError |
| R-001.2 | `GET /user/me` devuelve `preferences.llm_model` (null si no informado) | KeyError en respuesta |
| R-002.1 | `GET /chat/models` (sin auth) → 200 con `default` y `models[{id,label,description}]` | 404 (endpoint no existe) |
| R-002.2 | Cada modelo servido pertenece a la whitelist ∩ catálogo; con `LLM_ALLOWED_MODELS` recortada solo se sirven esos | 404 / filtro ausente |
| R-002.3 | `LLM_ALLOWED_MODELS` mal formada (espacios, entradas vacías) se parsea tolerante | error de parseo |
| R-003.1 | `PATCH /user/preferences {"llm_model": <válido>}` → 200 y persiste | 200 pero campo ignorado |
| R-003.2 | `PATCH` con modelo fuera de whitelist / `""` / 300 chars → 422 sin persistir | 200 indebido |
| R-003.3 | `PATCH {"llm_model": null}` → 200, vuelve a NULL (default); update parcial no toca otros campos | fallo validador |
| R-004.1 | `_resolve_model(pref)` con preferencia válida → la preferencia | función no existe |
| R-004.2 | `_resolve_model(None)` (anónimo / sin preferencia) → `settings.llm_model` | función no existe |
| R-004.3 | `_resolve_model(<huérfana fuera de whitelist>)` → default, sin excepción (degradación) | función no existe |
| R-005.1 | `GET /user/export` incluye `preferences.llm_model` | KeyError |

## Frontend — `tests/frontend/app/settings-model.test.tsx` (5 tests)

| ID | Descripción | Rojo esperado |
|---|---|---|
| R-006.1 | La sección "Modelo del asistente IA" se renderiza con las opciones de `GET /chat/models` (label + description) | sección ausente |
| R-006.2 | La preferencia actual del usuario aparece seleccionada; sin preferencia se marca el default | — |
| R-006.3 | Elegir un modelo llama a `api.updatePreferences({ llm_model })` | spy sin llamadas |
| R-006.4 | La nota «La velocidad de respuesta varía según la carga del servicio» está visible | texto ausente |
| R-006.5 | Si `GET /chat/models` falla, la sección muestra estado de error sin romper la página | crash |

## Notas

- R-004 se testea a nivel de unidad sobre la función de resolución en `chat_service`/`llm_client` (no sobre el stream SSE completo — el bucle agentic ya está cubierto por los tests de F-014; aquí solo cambia qué modelo se pasa).
- El caso "anónimo no ve el selector" no necesita test nuevo: `/settings` redirige a login sin sesión (cubierto por el comportamiento existente de la página, verificado en código).
- La migración BD (R-001) se valida en Fase B contra el modelo SQLAlchemy y en GATE 2 contra Supabase real (información_schema post-`apply_migration`).
