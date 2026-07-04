# Review — F-019 chat-model-selection (Fase B)

> Agente: reviewer (doble puerta) · Fecha: 2026-07-04
> Veredicto: **PASS** — 0 Bloqueantes · 0 Importantes · 3 Sugerencias

## Alcance revisado

Backend: `services/model_catalog.py` (nuevo), `core/config.py`, `models/user_preferences.py`,
`schemas/user.py`, `api/user.py`, `api/chat.py`, `services/chat_service.py`.
Frontend: `lib/api.ts`, `app/settings/page.tsx`. Tests: 12 BE + 5 FE nuevos.
Migración: `infra/migrations/add_llm_model_to_user_preferences.sql`.

## Verificaciones

- **Trazabilidad Spec↔tests:** los 6 R-nnn tienen tests con ID (`test_R_00x_y`); 12 BE + 5 FE, todos verdes.
- **Regresión:** suite BE completa 107 pass + 1 xfail; suite FE completa 74 pass + 2 skip. `tsc --noEmit` limpio.
- **SQL:** todo parametrizado; `llm_model` entra por `USER_PREFERENCES_UPDATE_FIELDS` (whitelist de columnas vigente) — sin interpolación de input.
- **Validación en capa correcta:** whitelist en Pydantic (`_check_llm_model`, import lazy de `allowed_models` que evita ciclo schemas↔services); BD solo garantiza forma (varchar 120 nullable).
- **Resolución robusta:** `resolve_model` nunca lanza — preferencia huérfana degrada al default con log; `_load_llm_preference` falla abierto (None) ante cualquier error de BD, el chat no se bloquea por la preferencia.
- **Race-safety UI:** `userMe` y `chatModels` cargan en paralelo; `setSelectedModel(prev => prev || default)` garantiza que la preferencia del usuario gana independientemente del orden de resolución.
- **Contrato API:** `RETURNING` del PATCH ampliado con `llm_model` (el response_model lo exponía pero la query no lo devolvía — detectado y corregido durante la propia Fase B).

## Sugerencias (no bloquean)

1. **`GET /chat/models` es cacheable** — metadatos estáticos; un `Cache-Control: public, max-age=300` ahorraría requests si el selector se consulta a menudo. Trivial de añadir cuando se toque `api/chat.py`.
2. **Elegir el default guarda `null`** (no el ID): diseño intencional — el usuario "sin preferencia" hereda futuros cambios de `LLM_MODEL` del servidor. Está comentado en `handleModel`, pero conviene recordarlo si algún día se muestra "tu modelo actual" en otra vista.
3. **`get_model()` en `llm_client` queda sin uso directo** en el flujo del chat (lo sustituye `resolve_model`); se conserva por compatibilidad. Candidato a limpieza en el próximo refactor que toque `llm_client.py`.
