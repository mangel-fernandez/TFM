# Spec: Chat agentic con tool use + streaming (proveedor LLM configurable)

> Feature: `agentic-chat` · `features.json` id F-014
> Plantilla: `.harness/templates/proyecto/spec-bdd.md.template`
> Estado: borrador → GATE 1
> Origen: informe de optimización 2026-07-02 (§1.1, §1.2) + mini-GATE 0 aprobado (stack-tecnico.md §5.2)

## Contexto

El chat actual decide qué contexto inyectar mediante heurísticas de keywords y regex (`_has_keywords`, `_find_ticker`), lo que produce falsos positivos, imposibilita consultas compuestas y no aprovecha las capacidades agentic del LLM. Además, la respuesta llega en bloque (sin streaming) y el proveedor LLM está acoplado al SDK de Anthropic con una API key de pago nunca provista — el chat no funciona en ningún entorno.

Esta feature migra el chat a **tool use nativo**: el modelo decide qué funciones de datos invocar (búsqueda de activos, detalle, análisis de cartera, noticias), el backend las ejecuta y el modelo compone la respuesta, entregada en **streaming SSE**. El cliente LLM pasa a ser **agnóstico del proveedor** (SDK `openai` + `base_url` configurable), con NVIDIA NIM `gpt-oss-120b` (free tier) como proveedor por defecto. *(Enmienda 2026-12-28: NVIDIA retiró `gpt-oss-120b`; el default es `nvidia/nemotron-3.5-lightning-30b-a3b` — ver `model-selection.md`.)*

## Requerimientos

- **R-001:** Cliente LLM agnóstico del proveedor, configurado por entorno (`LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`), con NVIDIA NIM como valores por defecto de base_url/modelo.
- **R-002:** Registro de tools de solo lectura expuestas al modelo: `search_assets`, `get_asset_detail`, `analyze_portfolio`, `search_news`, `get_market_snapshot`.
- **R-003:** Bucle agentic de tool use: el modelo solicita tools, el backend las ejecuta y devuelve resultados, hasta respuesta final o límite de iteraciones.
- **R-004:** Tool adicional `get_my_portfolio` disponible **solo** para usuarios autenticados (reemplaza la inyección incondicional de contexto de cartera).
- **R-005:** Nuevo endpoint `POST /chat/stream` con respuesta SSE (deltas de texto + eventos de estado de tools + evento final). El endpoint `POST /chat` existente se conserva como fallback no-streaming sobre el mismo motor agentic.
- **R-006:** Se conservan los controles existentes: rate limit 30/min, límite guest 10 mensajes/día por IP, persistencia de historial en BD para usuarios autenticados, validación `max_length=2000`.
- **R-007:** Modo degradado sin `LLM_API_KEY`: mensaje claro de no-configurado, sin heurísticas ni llamadas al proveedor.
- **R-008:** Frontend: la página de chat consume el stream SSE con render incremental del texto y muestra un indicador mientras el modelo ejecuta tools; si el stream falla a mitad, muestra error recuperable sin perder el historial local.

## Escenario: R-001 — Cliente LLM configurable por entorno

**Dado** un backend con `LLM_API_KEY` definida, `LLM_BASE_URL=https://integrate.api.nvidia.com/v1` y `LLM_MODEL=openai/gpt-oss-120b`
**Cuando** el servicio de chat construye el cliente LLM
**Entonces** el cliente es un `AsyncOpenAI` apuntando a esa base_url con ese modelo, y ningún módulo del chat importa el SDK `anthropic`

**Dado** un backend con `LLM_BASE_URL` y `LLM_MODEL` sin definir pero `LLM_API_KEY` definida
**Cuando** se construye el cliente
**Entonces** se usan los defaults NVIDIA NIM (`https://integrate.api.nvidia.com/v1`, `openai/gpt-oss-120b`)

## Escenario: R-002 — Tools expuestas al modelo

**Dado** el registro de tools del chat
**Cuando** se genera la lista de tools para la llamada al LLM
**Entonces** contiene exactamente `search_assets`, `get_asset_detail`, `analyze_portfolio`, `search_news`, `get_market_snapshot` (más `get_my_portfolio` si hay usuario autenticado), cada una con JSON Schema válido de parámetros
**Y** ninguna tool realiza escrituras (todas son de consulta)

## Escenario: R-003 — Bucle agentic de tool use

**Dado** un mensaje de usuario "¿cuál es el precio de AAPL?"
**Cuando** el modelo responde con una tool call `get_asset_detail(ticker="AAPL")`
**Entonces** el backend ejecuta la tool, añade el resultado a la conversación y reinvoca al modelo, repitiendo hasta obtener respuesta final de texto

**Dado** una tool que lanza excepción o devuelve vacío durante el bucle
**Cuando** el backend captura el fallo
**Entonces** devuelve al modelo un resultado de error descriptivo (no una excepción HTTP) y el bucle continúa, permitiendo al modelo responder con la información disponible

**Dado** un bucle que alcanza el límite de iteraciones (5) sin respuesta final
**Cuando** se agota el límite
**Entonces** se fuerza una última llamada sin tools para que el modelo componga respuesta con lo recopilado

## Escenario: R-004 — Cartera del usuario como tool autenticada

**Dado** un usuario autenticado con cartera guardada y la pregunta "¿cómo va mi cartera?"
**Cuando** el modelo invoca `get_my_portfolio`
**Entonces** la tool devuelve la cartera default (o la más reciente) con posiciones y precios actuales, consultada con el `user_id` del token — nunca con un id provisto por el modelo

**Dado** un usuario invitado (sin token)
**Cuando** se genera la lista de tools
**Entonces** `get_my_portfolio` no está en la lista y el modelo no puede invocarla

## Escenario: R-005 — Streaming SSE con fallback no-streaming

**Dado** una petición `POST /chat/stream` válida
**Cuando** el modelo genera la respuesta
**Entonces** el backend emite eventos SSE: `event: delta` con fragmentos de texto según se generan, `event: tool` cuando inicia la ejecución de una tool (con su nombre), y `event: done` con metadata final (`is_guest`)

**Dado** una petición al endpoint existente `POST /chat`
**Cuando** se procesa
**Entonces** responde JSON `{reply, is_guest}` como hasta ahora, usando el mismo motor agentic (sin heurísticas de keywords)

**Dado** un error del proveedor LLM a mitad de stream (timeout, 429 de cuota, 5xx)
**Cuando** ocurre el fallo
**Entonces** el backend emite `event: error` con mensaje amigable (sin detalles internos ni API keys) y cierra el stream limpiamente

## Escenario: R-006 — Controles existentes intactos

**Dado** un invitado que ya envió 10 mensajes hoy
**Cuando** envía el 11º a `/chat` o `/chat/stream`
**Entonces** recibe 429 con el mensaje de límite guest, sin invocar al LLM

**Dado** un usuario autenticado que conversa vía `/chat/stream`
**Cuando** la respuesta se completa
**Entonces** el par (mensaje, respuesta) se persiste en `chat_history` igual que en el flujo actual

> **Enmienda 2026-07-11 (muro premium, F-037):** desde F-037 la UI oficial
> (FloatingAssistant) exige sesión iniciada — los invitados ven un muro
> "Asistente Premium" con CTA a `/signup` en lugar del input (ver Spec
> `global-ai-widget.md` R-005). Los escenarios guest de esta Spec (R-004
> "usuario invitado sin token", R-006 "límite 10/día") **siguen vigentes como
> contrato de API**: el backend permanece accesible sin token con sus límites
> como defensa en profundidad frente a clientes no oficiales.

**Dado** un mensaje de más de 2000 caracteres
**Cuando** se valida el request
**Entonces** se rechaza con 422 antes de cualquier llamada al proveedor

## Escenario: R-007 — Modo degradado sin API key

**Dado** un backend sin `LLM_API_KEY`
**Cuando** llega cualquier mensaje a `/chat` o `/chat/stream`
**Entonces** responde con un mensaje claro de que el asistente no está configurado (indicando la variable `LLM_API_KEY`), sin llamadas de red al proveedor y sin ejecutar tools

## Escenario: R-008 — Frontend con render incremental

**Dado** la página de chat y un mensaje enviado
**Cuando** llegan eventos `delta` del stream
**Entonces** el texto del mensaje del asistente crece incrementalmente en pantalla sin esperar al final

**Dado** un evento `tool` recibido durante el stream
**Cuando** se procesa
**Entonces** se muestra un indicador de actividad con el nombre legible de la herramienta (p. ej. "Consultando datos de AAPL…") hasta que llega el siguiente delta

**Dado** un stream que se corta con `event: error` o fallo de red
**Cuando** el frontend lo detecta
**Entonces** muestra el mensaje de error como respuesta del asistente, conserva el historial local y permite reintentar

## Notas de diseño

*(Integrado de architect — descomposición estructural)*

**Backend (módulos):**
- `services/llm_client.py` *(nuevo)*: factory del `AsyncOpenAI` con settings; función `is_configured()`. Único punto de acoplamiento al proveedor.
- `services/chat_tools.py` *(nuevo)*: registro de tools — para cada tool: JSON Schema (formato OpenAI `tools`) + executor async que delega en los servicios existentes (`asset_service`, `portfolio_service`, `news_service`). `build_tools(user_id)` devuelve la lista según autenticación. Executors devuelven strings JSON compactos (límite de tamaño por resultado para no reventar el contexto).
- `services/chat_service.py` *(reescrito)*: `run_agent_stream(message, history, db, user_id) -> AsyncIterator[event]` — bucle tool-use con `client.chat.completions.create(stream=True, tools=...)`; acumula tool calls de los chunks, ejecuta, reinyecta como `role: "tool"`, repite (máx 5). `handle_chat` (no-streaming) consume el mismo iterador y concatena. Se eliminan `_has_keywords`, `_find_ticker`, `_find_numbers`, `_build_market_context`, `_build_news_context`; `_build_portfolio_context` se convierte en el executor de `get_my_portfolio`. `_save_chat`/`_load_chat_history` se conservan (con logging de errores en vez de `pass` silencioso).
- `api/chat.py`: añade `POST /chat/stream` (`StreamingResponse`, `media_type="text/event-stream"`, headers anti-buffering). Guest limit y rate limit compartidos entre ambos endpoints (el contador guest cuenta mensajes, no endpoints).
- `core/config.py`: `llm_api_key`, `llm_base_url` (default NIM), `llm_model` (default `openai/gpt-oss-120b`). Las `anthropic_*` se retiran de config y `.env.example`.
- `requirements.txt`: `+openai`, `-anthropic`.

**Frontend:**
- `lib/api.ts`: `chatStream(message, history, callbacks)` — `fetch` con `ReadableStream` + parser SSE ligero (sin dependencia nueva); adjunta JWT igual que `fetchApi`; expone `onDelta`, `onTool`, `onDone`, `onError`.
- `app/chat/page.tsx`: estado del mensaje en curso actualizado por deltas; indicador de tool activa; en fallo de `/chat/stream` completo (p. ej. red), fallback a `api.chatSend` no-streaming.

**Contrato SSE (formato de eventos):**
```
event: tool   → data: {"name": "get_asset_detail", "label": "Consultando AAPL…"}
event: delta  → data: {"text": "..."}
event: error  → data: {"message": "..."}
event: done   → data: {"is_guest": true}
```

**System prompt:** se conserva el actual (sin consejos de inversión, disclaimer) adaptado a tool use (instrucción de usar tools cuando falten datos, no inventar cifras).

## Casos límite considerados

- Mensaje sin necesidad de tools ("hola") → respuesta directa en streaming, cero tool calls.
- Modelo solicita tool inexistente o argumentos inválidos según schema → resultado de error al modelo, bucle continúa.
- Argumentos con ticker vacío o >20 chars → executor valida y devuelve error descriptivo al modelo.
- Cliente aborta la conexión a mitad de stream → backend cancela la generación y no persiste respuesta parcial en historial.
- Cuota NVIDIA agotada (429/402 del proveedor) → `event: error` con "El asistente está saturado, inténtalo en unos minutos"; log warning con status code (sin key).
- Historial recibido con >10 mensajes → se trunca a los últimos 10 (comportamiento actual).
- Resultados de tools muy grandes (p. ej. cartera de 50 activos) → executor trunca/resume a un máximo definido por tool.

## Fuera de alcance

- Evaluación cuantitativa comparativa de modelos/proveedores (candidata a feature propia — informe §1.3).
- Cambios en el pipeline RAG de noticias (embeddings, índices) más allá de exponer `search_news` como tool.
- Memoria conversacional de largo plazo o resúmenes de historial.
- UI de selección de modelo por el usuario.
- Migración de los TTLs de caché de mercado (informe §2.2 — feature aparte).

## Implicaciones de seguridad (Tanda B — completar si auth, PII, pagos, infra o tokens)

| R-nnn | Superficie | Comportamiento / restricción esperada |
|---|---|---|
| R-001 | tokens | `LLM_API_KEY` solo en env/Render; nunca en respuestas, logs ni eventos SSE |
| R-002/R-003 | input (prompt injection) | Todas las tools son de solo lectura; los argumentos generados por el modelo se validan contra schema y con sanitización de ticker/query antes de tocar servicios. Ninguna tool acepta SQL, rutas ni user_ids |
| R-004 | auth / datos | `get_my_portfolio` resuelve la cartera exclusivamente por el `user_id` del JWT verificado; el modelo no puede pasar identificadores de otros usuarios |
| R-005 | datos | `event: error` nunca expone stacktraces, URLs internas con token ni claves; mensajes genéricos |
| R-006 | abuso | Guest limit y rate limit aplican a ambos endpoints; el streaming no abre vía de bypass del contador |
| R-007 | disponibilidad | Modo degradado sin llamadas de red — evita filtrar en errores la existencia/ausencia de la key |
