# Spec: Selección de modelo LLM del chat (por usuario registrado)

> Feature: `chat-model-selection` · `features.json` id F-019
> Plantilla: `.harness/templates/proyecto/spec-bdd.md.template`
> Estado: borrador → GATE 1
> Origen: propuesta del humano 2026-07-04 (chat con modelo configurable por usuario, lista corta curada de build.nvidia.com)

## Contexto

El chat agentic (F-014) usa un único modelo global (`LLM_MODEL`). Se quiere que los usuarios **sin registrar** usen siempre el modelo por defecto del servidor (pasa a ser `openai/gpt-oss-20b`, el más ligero para la cuota compartida del free tier), y que los usuarios **registrados** puedan elegir su modelo en Ajustes entre una **lista corta curada** de modelos NIM, todos verificados con tool calling (requisito del chat agentic) con la clave real del proyecto. La UI debe indicar que la velocidad de respuesta varía según la carga del servicio.

## Catálogo curado (verificado 2026-07-04 con la clave del proyecto)

| ID (API) | Etiqueta UI | Descripción corta | Verificación |
|---|---|---|---|
| `openai/gpt-oss-20b` | GPT-OSS 20B | MoE compacto de razonamiento, eficiente en créditos. **Default del servidor.** | En producción (chat F-014) |
| `openai/gpt-oss-120b` | GPT-OSS 120B | MoE de razonamiento grande, mejor calidad de respuesta. | Respuesta OK 126 s (2026-07-04) |
| `meta/llama-3.3-70b-instruct` | Llama 3.3 70B | Razonamiento avanzado, matemáticas y function calling. | tool_calls PASS 41,8 s |
| `meta/llama-3.1-8b-instruct` | Llama 3.1 8B | Compacto y muy rápido; buena opción bajo carga. | tool_calls PASS 2,1 s |
| `qwen/qwen3-next-80b-a3b-instruct` | Qwen3 Next 80B | Híbrido MoE optimizado para contexto largo. | tool_calls PASS 3,4 s |
| `nvidia/llama-3.3-nemotron-super-49b-v1.5` | Nemotron Super 49B | Eficiente para razonamiento avanzado y tool calling. | tool_calls PASS 2,6 s |

Los demás modelos del catálogo NIM quedan excluidos por decisión de diseño: multimodales/VLM/omni no aportan al chat de texto con tools, los >200B queman la cuota compartida, y todo modelo no verificado en vivo puede romper el chat si NVIDIA lo retira (son NIM "preview").

### Enmienda 2026-12-28 — catálogo rehecho tras la retirada de NVIDIA

Los 6 modelos de la tabla anterior devuelven `410 Gone` ("reached its end of life", retirados entre 2026-07-27 y 2026-11-18) y el chat mostraba siempre "El asistente está saturado o no disponible". Catálogo nuevo, verificado el 2026-12-28 con la clave del proyecto y el bucle agentic completo (tool call → resultado de la tool → respuesta final en español, con el `SYSTEM_PROMPT` y las tools reales):

| ID NIM | Etiqueta | Bucle completo |
|---|---|---|
| `nvidia/nemotron-3.5-lightning-30b-a3b` | Nemotron 3.5 Lightning | 4,6 s — **default del servidor** |
| `nvidia/nemotron-3.5-super-vl-120b-a12b` | Nemotron 3.5 Super 120B | 3,8 s |
| `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning` | Nemotron 3 Nano Reasoning | 19,1 s |
| `qwen/qwen4-35b-a3b` | Qwen4 35B | 100,9 s (cola bajo carga) |

Descartados en la sonda: `minimaxai/minimax-m3.1-flash`, `moonshotai/kimi-k3.1-pro` y `z-ai/glm-5.3-flash` (timeout >360 s); `nvidia/nemotron-3-ultra-550b-a55b`, `google/gemma-3-12b-it` y `nvidia/nemotron-3.5-decision-8b` (404 para la cuenta). El criterio original de excluir VLM/omni se relaja: son los únicos de tamaño medio vigentes y funcionan como modelos de texto con tools.

Robustez añadida (R-004.4/R-004.5, R-002.4): `LLM_MODEL` y `LLM_ALLOWED_MODELS` viven en el dashboard de Render, así que `services/model_catalog.py` mantiene `RETIRED_MODELS`. Un `LLM_MODEL` retirado degrada al default vigente (con log warning) y nunca se envía al proveedor; un `LLM_MODEL` desconocido pero no retirado (otro proveedor vía `LLM_BASE_URL`) se respeta. Una whitelist sin ningún modelo vigente sirve el catálogo completo en vez de un selector vacío.

## Requerimientos

- **R-001:** La tabla `user_preferences` admite `llm_model` (varchar 120, nullable; NULL = default del servidor).
- **R-002:** El backend expone `GET /chat/models` (público) con el catálogo permitido (id, etiqueta, descripción) y el default vigente; la whitelist se configura con `LLM_ALLOWED_MODELS` (CSV) y solo se sirven modelos que estén a la vez en la whitelist y en el catálogo con metadatos.
- **R-003:** `PATCH /user/preferences` acepta `llm_model` validado contra la whitelist (422 fuera de lista; `null` = volver al default).
- **R-004:** El chat resuelve el modelo por petición: registrado con preferencia → su modelo; anónimo o sin preferencia → `LLM_MODEL`. Una preferencia huérfana (modelo retirado de la whitelist) degrada al default sin error.
- **R-005:** El export GDPR incluye `llm_model` en `preferences`.
- **R-006:** La pantalla de Ajustes muestra a los usuarios registrados un selector "Modelo del asistente IA" con etiqueta y descripción por modelo y la nota «La velocidad de respuesta varía según la carga del servicio»; los anónimos no ven el selector.

## Escenario: R-001 — Esquema ampliado

**Dado** la base de datos con la tabla `user_preferences` existente
**Cuando** se aplica la migración `add_llm_model_to_user_preferences`
**Entonces** existe la columna `llm_model varchar(120)` nullable sin default, el modelo SQLAlchemy `UserPreferences` y el schema `UserPreferencesOut` la exponen (NULL para las filas existentes), y `GET /user/me` la devuelve como `preferences.llm_model = null` sin romper contratos previos.

## Escenario: R-002 — Catálogo público de modelos

**Dado** el backend configurado con `LLM_ALLOWED_MODELS` y `LLM_MODEL=openai/gpt-oss-20b`
**Cuando** cualquier cliente (autenticado o no) llama a `GET /chat/models`
**Entonces** responde 200 con `{"default": "openai/gpt-oss-20b", "models": [...]}` donde cada modelo tiene `id`, `label` y `description`, solo aparecen modelos de la whitelist con metadatos en el catálogo, y si `LLM_ALLOWED_MODELS` no está definida se sirve el catálogo curado completo (los 6 verificados).

## Escenario: R-003 — PATCH valida contra whitelist

**Dado** un usuario autenticado
**Cuando** envía `PATCH /user/preferences` con `{"llm_model": "meta/llama-3.1-8b-instruct"}`
**Entonces** responde 200 y persiste el valor; con un modelo fuera de la whitelist (`"foo/evil-model"`, `""`, un string de 300 caracteres) responde 422 sin persistir; con `{"llm_model": null}` responde 200 y guarda NULL (vuelta al default); y la actualización es parcial (no toca theme/language/etc.).

## Escenario: R-004 — Resolución de modelo por petición

**Dado** el chat agentic en funcionamiento
**Cuando** un usuario registrado con `llm_model = "qwen/qwen3-next-80b-a3b-instruct"` envía un mensaje
**Entonces** la llamada al proveedor usa ese modelo; si el usuario no tiene preferencia (NULL) o es anónimo, usa `LLM_MODEL`; y si la preferencia guardada ya no está en la whitelist (modelo retirado), usa `LLM_MODEL` sin fallar ni bloquear el chat.

## Escenario: R-005 — Export GDPR incluye la preferencia

**Dado** un usuario autenticado con `llm_model` informado
**Cuando** llama a `GET /user/export`
**Entonces** el JSON incluye `preferences.llm_model` con su valor (o `null` si no está informado), sin error de serialización.

## Escenario: R-006 — Selector en Ajustes

**Dado** un usuario autenticado en `/settings`
**Cuando** la pantalla carga
**Entonces** ve la sección "Modelo del asistente IA" con un selector poblado desde `GET /chat/models` (etiqueta + descripción, el default marcado), su preferencia actual seleccionada, la nota «La velocidad de respuesta varía según la carga del servicio», y al elegir otro modelo se persiste vía `PATCH /user/preferences` con feedback de guardado; **y cuando** el visitante es anónimo **entonces** la sección no se muestra (o muestra "Inicia sesión para elegir modelo").

## Notas de diseño

- **Punto único de resolución:** `llm_client.get_model()` gana un parámetro opcional (`get_model(preferred: str | None)`) o `chat_service` resuelve `model = preferred if preferred in allowed else settings.llm_model`. La preferencia llega a `run_agent_stream` desde `api/chat.py` (que ya tiene `user` y `db`; una query ligera a `user_preferences` solo si hay usuario).
- **Catálogo:** constante `MODEL_CATALOG` en el backend (id → label, description) + `llm_allowed_models: str` en `core/config.py` (CSV; default = los 6 IDs). La intersección whitelist∩catálogo es lo que sirve `GET /chat/models`. Añadir un modelo = verificarlo con la sonda + añadirlo a la constante (o solo a la env var si ya está en el catálogo).
- **Validación:** `UserPreferencesUpdate.llm_model` con `field_validator` contra la whitelist (patrón `ALLOWED_THEMES`/`ALLOWED_CURRENCIES` existente). `USER_PREFERENCES_UPDATE_FIELDS` gana `llm_model`.
- **Frontend:** `lib/api.ts` gana `getChatModels()` y el tipo de preferencias el campo `llm_model`; `/settings` añade la sección (patrón de las existentes: divisa, idioma, tema).
- **Anónimos:** sin cambio — nunca se consulta preferencia sin `user_id`.

## Diseño BD

Integrado desde `progress/db_model-selection.md` (database-reviewer, PASS): columna única `llm_model varchar(120)` nullable sin default (ALTER O(1), sin backfill, filas existentes → NULL = default del servidor), sin CHECK de valores (la whitelist es configuración, no esquema), sin índices, RLS existente cubre la columna, migración vía MCP `apply_migration`, reversible con DROP COLUMN.

## Casos límite considerados

- Preferencia guardada de un modelo luego retirado de `LLM_ALLOWED_MODELS` → el chat degrada al default sin error (R-004); la UI mostrará el default como seleccionado.
- `LLM_ALLOWED_MODELS` mal formada (espacios, entradas vacías) → parseo tolerante (trim, descartar vacíos).
- Usuario registrado sin fila en `user_preferences` (lazy upsert de `GET /me` ya la crea; el chat trata "sin fila" = "sin preferencia").
- Cambio de modelo con el chat abierto → aplica en el siguiente mensaje (el modelo se resuelve por petición, sin estado en sesión).
- `GET /chat/models` con `LLM_API_KEY` sin configurar → sigue respondiendo el catálogo (la UI de Ajustes no depende del chat operativo).

## Fuera de alcance

- Selección de modelo para usuarios anónimos (siempre default — decisión de producto).
- Parámetros por usuario más allá del modelo (temperature, max_tokens…).
- Claves API por usuario (todos comparten la clave del servidor — implicación de cuota documentada).
- Telemetría de uso/latencia por modelo (candidato a informe de optimización).
- i18n de los literales nuevos (F-018).

## Implicaciones de seguridad (Tanda B)

| R-nnn | Superficie | Comportamiento / restricción esperada |
|---|---|---|
| R-002 | endpoint público | Solo expone metadatos estáticos del catálogo (nunca la API key, ni la base_url interna si se considera sensible). Sin datos de usuario. |
| R-003 | input → proveedor externo | El string de modelo del cliente JAMÁS llega al proveedor sin pasar la whitelist (server-side); 422 fuera de lista. SQL parametrizado + `USER_PREFERENCES_UPDATE_FIELDS` (patrón whitelist de columnas vigente). |
| R-004 | resolución | La degradación de preferencia huérfana es silenciosa hacia el usuario pero se loguea (sin PII, patrón `user_hash`) para detectar retiradas de modelos. |
| R-005 | datos | La preferencia es dato de usuario exportable (portabilidad) y se borra con la cuenta (CASCADE vigente). |
| Global | cuota | Todos los modelos ofertados comparten la clave/cuota del servidor: la lista corta ES el control de coste — no ampliar sin verificar coste/latencia. |
