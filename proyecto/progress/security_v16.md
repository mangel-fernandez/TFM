# Security review — feature F-011 (v1.6 refactorization)

> Agente: security-auditor · Fecha: 2026-06-30
> Plantilla: `.harness/templates/proyecto/report-security.md.template`
> Chat: `FAIL -> progress/security_v16.md`

---
feature_id: F-011
evaluator: security-auditor
verdict: FAIL
spec_file: N/A (retroactive audit, no formal spec)
---

**Veredicto:** FAIL (1 Critico, 3 Altos, 5 Medios, 4 Informativos bloquean GATE 2)

## Escaneos Tanda B (automaticos)

| Escaneo | Resultado | Notas |
|---|---|---|
| Secretos | N/A | Auditoria retroactiva — escaneo manual inline |
| Audit deps | N/A | Sin pip-audit ejecutado; revisado manualmente |
| SAST | N/A | Sin SAST ejecutado; revision manual de codigo |

## Hallazgos

### SEC-01 — CRITICO: SQL injection via dynamic column names in update functions

| Campo | Detalle |
|---|---|
| **Severidad** | Critico |
| **Ubicacion** | `proyecto/src/backend/services/portfolio_crud_service.py:91-99` (update_portfolio) y lineas 213-221 (update_asset) |
| **Descripcion** | Las funciones `update_portfolio` y `update_asset` construyen la clausula SET de SQL dinámicamente usando f-strings: `sets = ", ".join(f"{k} = :{k}" for k in fields)` donde `fields` proviene de `data.model_dump(exclude_unset=True)`. Aunque los **valores** se pasan como parametros bind (`:name`), los **nombres de columna** (`k`) se interpolan directamente en la cadena SQL via f-string (`text(f"UPDATE ... SET {sets} ..."`). |
| **Vector de explotacion** | Pydantic `model_dump()` solo devuelve campos definidos en el schema (`PortfolioUpdate` tiene `name`, `description`, `currency`, `benchmark`; `AssetUpdate` tiene `quantity`, `avg_buy_price`, `notes`). Dado que Pydantic rechaza campos extra por defecto (`model_config` no tiene `extra="allow"`), un atacante NO puede inyectar nombres de columna arbitrarios a traves del body JSON. Sin embargo, el patron es inherentemente peligroso: si en el futuro alguien agrega `extra="allow"` al schema o cambia la fuente de datos, se convierte en SQL injection explotable inmediatamente. Es una "bomba de tiempo" arquitectonica. |
| **Riesgo real actual** | Bajo (mitigado por Pydantic), pero el patron es un anti-patron de seguridad reconocido (CWE-89). |
| **Recomendacion** | Usar una whitelist explicita de columnas permitidas: `ALLOWED_FIELDS = {"name", "description", "currency", "benchmark"}` y filtrar `fields = {k: v for k, v in fields.items() if k in ALLOWED_FIELDS}` ANTES de interpolar en SQL. Alternativamente, migrar a SQLAlchemy ORM para las operaciones de update. |

### SEC-02 — ALTO: Debug mode habilitado por defecto en produccion

| Campo | Detalle |
|---|---|
| **Severidad** | Alto |
| **Ubicacion** | `proyecto/src/backend/core/config.py:9` |
| **Descripcion** | `debug: bool = True` como valor por defecto. Si el despliegue en produccion no define explicitamente `DEBUG=false` en las variables de entorno, la aplicacion arranca con debug habilitado. |
| **Vector de explotacion** | Con `debug=True`, SQLAlchemy echo (`db/session.py:8` — `echo=settings.debug`) registra TODAS las queries SQL en los logs, incluyendo potencialmente datos de usuario (user_id, contenido de portfolios, chat history). FastAPI en modo debug puede exponer stack traces con rutas internas del servidor. |
| **Recomendacion** | Cambiar el default a `debug: bool = False`. El valor `True` solo debe activarse explicitamente en desarrollo local. |

### SEC-03 — ALTO: Error message leaks internal exception details to client

| Campo | Detalle |
|---|---|
| **Severidad** | Alto |
| **Ubicacion** | `proyecto/src/backend/services/chat_service.py:264` |
| **Descripcion** | `reply = f"Error al generar respuesta: {str(e)}"` — el contenido completo de la excepcion se devuelve al usuario como texto de la respuesta del chat. |
| **Vector de explotacion** | Excepciones de la API de Anthropic pueden contener: URLs internas, claves parciales, nombres de modelos internos, stack traces, y metadata del servidor. Esta informacion facilita reconnaissance para ataques posteriores. Ademas, se guarda en `chat_history` en la BD (linea 268), persistiendo la fuga. |
| **Recomendacion** | Devolver un mensaje generico al usuario: `"Error al procesar tu mensaje. Intentalo de nuevo."`. Registrar el error real con `logger.exception()` en el servidor. |

### SEC-04 — ALTO: Finnhub API key exposed in URL query parameters

| Campo | Detalle |
|---|---|
| **Severidad** | Alto |
| **Ubicacion** | `proyecto/src/backend/services/finnhub_client.py:25,40,54,72,88,101,113,125` |
| **Descripcion** | La API key de Finnhub se envia como parametro de query en TODAS las llamadas HTTP: `params={"symbol": symbol, "token": _token()}`. Esto es una limitacion del diseno de la API de Finnhub (no soporta header auth en el plan free), pero las URLs con tokens aparecen en: logs de httpx, logs de proxy/WAF intermedios, y potencialmente en los logs de debug habilitados (SEC-02). |
| **Vector de explotacion** | Con debug=True y echo=True, las URLs completas con el API key pueden quedar registradas en stdout/stderr. Si los logs se envian a un servicio de logging centralizado o se exponen via un endpoint de monitoring, la key queda comprometida. |
| **Recomendacion** | (1) Desactivar debug por defecto (SEC-02). (2) Configurar httpx para NO loggear URLs completas en produccion (filtrar el parametro `token`). (3) Documentar que esto es una limitacion de la API de Finnhub y que se acepta el riesgo residual para el plan free. |

### SEC-05 — MEDIO: Guest rate limiting uses in-memory dict (bypassable, no persistence)

| Campo | Detalle |
|---|---|
| **Severidad** | Medio |
| **Ubicacion** | `proyecto/src/backend/api/chat.py:17-28` |
| **Descripcion** | `_guest_counts` es un `defaultdict` en memoria. Se pierde al reiniciar el servidor. Ademas, `request.client.host` devuelve la IP del ultimo proxy en vez de la IP real si hay un reverse proxy (Render, Cloudflare) sin configurar `ProxyHeadersMiddleware` o `trusted_hosts`. |
| **Vector de explotacion** | (1) Un atacante puede agotar el rate limit, esperar a que el servidor reinicie (frecuente en Render free tier), y obtener 10 mensajes mas gratis. (2) Detras de un CDN/proxy, todos los usuarios comparten la misma IP del proxy, bloqueando a usuarios legitimos mientras el atacante usa otra ruta. (3) No hay rate limiting para usuarios autenticados, que podrian abusar del endpoint de chat sin limite. |
| **Recomendacion** | (1) Usar Redis o la BD para persistir contadores de rate limit. (2) Configurar `ProxyHeadersMiddleware` con `trusted_hosts` para obtener la IP real del header `X-Forwarded-For`. (3) Aplicar un rate limit mas alto (pero existente) para usuarios autenticados via `slowapi`. |

### SEC-06 — MEDIO: Missing input validation on ChatRequest and AlertCreate schemas

| Campo | Detalle |
|---|---|
| **Severidad** | Medio |
| **Ubicacion** | `proyecto/src/backend/schemas/chat.py:5-12` (ChatMessage, ChatRequest) y lineas 20-23 (AlertCreate) |
| **Descripcion** | `ChatRequest.message` no tiene `max_length`. Un atacante puede enviar mensajes de megabytes que se procesan por multiples servicios (context building, Anthropic API, persistencia en BD). `ChatMessage.role` acepta cualquier string, no esta restringido a `"user"` o `"assistant"`. `AlertCreate.symbol` no tiene `max_length` ni regex de validacion. `AlertCreate.threshold` no tiene rango minimo/maximo. |
| **Vector de explotacion** | (1) Mensajes gigantes pueden causar DoS por consumo de memoria y tiempo de procesamiento. (2) Roles arbitrarios podrian confundir al modelo LLM (prompt injection via role manipulation: `role="system"`). (3) Symbols de longitud arbitraria se pasan directamente a queries SQL parametrizadas y a la API de Finnhub. |
| **Recomendacion** | Agregar `max_length` a `ChatRequest.message` (ej: 2000 chars), restringir `ChatMessage.role` a un `Literal["user", "assistant"]`, agregar `max_length=20` y regex pattern a `AlertCreate.symbol`, y definir rangos para `threshold`. |

### SEC-07 — MEDIO: No .env.template file tracked in repository

| Campo | Detalle |
|---|---|
| **Severidad** | Medio |
| **Ubicacion** | Raiz del proyecto y `proyecto/` |
| **Descripcion** | El `.gitignore` excluye correctamente `.env` y `.env.*` pero permite `.env.template`. Sin embargo, no existe ningun fichero `.env.template` en el repositorio. Los nuevos desarrolladores no tienen referencia de que variables de entorno son necesarias para ejecutar la aplicacion. |
| **Vector de explotacion** | No es directamente explotable, pero aumenta el riesgo de que un desarrollador nuevo: (1) cree un `.env.example` con valores reales y lo comitee accidentalmente, o (2) no configure variables criticas como `SUPABASE_JWT_SECRET`, dejando la autenticacion deshabilitada (ver SEC-08). |
| **Recomendacion** | Crear `proyecto/src/backend/.env.template` con todas las variables necesarias usando valores placeholder vacios o ficticios (nunca reales). Ejemplo: `SUPABASE_JWT_SECRET=`, `FINNHUB_API_KEY=`, etc. |

### SEC-08 — MEDIO: Application starts without JWT secret, disabling auth silently

| Campo | Detalle |
|---|---|
| **Severidad** | Medio |
| **Ubicacion** | `proyecto/src/backend/core/config.py:16` y `proyecto/src/backend/core/auth.py:38-39` |
| **Descripcion** | `supabase_jwt_secret: str = ""` (default vacio en config). En `_decode_token`, si `secret` es falsy (empty string), se lanza HTTP 500 con `"Auth not configured"`. Esto significa que los endpoints protegidos devuelven 500 en vez de funcionar. Sin embargo, la aplicacion arranca sin error ni warning, dando la impresion de que todo esta operativo. |
| **Vector de explotacion** | No es explotable directamente (los endpoints protegidos fallan con 500, no con bypass). Sin embargo, el fallo silencioso al arranque es una mala practica: un despliegue a produccion sin la variable configurada parecera funcional hasta que un usuario intente autenticarse. |
| **Recomendacion** | Validar la presencia de `SUPABASE_JWT_SECRET` al arranque (en el lifespan) y emitir un warning critico o fallar fast si no esta configurada. Considerar hacer el campo obligatorio sin default: `supabase_jwt_secret: str` (sin `= ""`). |

### SEC-09 — MEDIO: slowapi limiter configured but not applied to any endpoint

| Campo | Detalle |
|---|---|
| **Severidad** | Medio |
| **Ubicacion** | `proyecto/src/backend/main.py:27,47-48` |
| **Descripcion** | Se crea un `Limiter` y se registra el handler de `RateLimitExceeded`, pero no se aplica el decorador `@limiter.limit()` a ningun endpoint. El rate limiting global via slowapi es efectivamente un no-op. Solo existe el rate limiting manual de guests en `chat.py`. |
| **Vector de explotacion** | Todos los endpoints publicos (search, news, asset detail, portfolio analyze) y todos los endpoints autenticados (portfolio CRUD, alerts, chat para usuarios logueados) no tienen limite de tasa. Un atacante puede hacer scraping masivo de datos de mercado o realizar ataques de fuerza bruta contra endpoints costosos (stress-test, rebalance, chat con LLM). |
| **Recomendacion** | Aplicar `@limiter.limit("X/minute")` a los endpoints mas criticos: chat (autenticado), stress-test, rebalance, reports. Aplicar limites mas altos a endpoints de lectura publica. |

### SEC-10 — INFORMATIVO: Security headers incompletos

| Campo | Detalle |
|---|---|
| **Severidad** | Informativo |
| **Ubicacion** | `proyecto/src/backend/main.py:59-65` |
| **Descripcion** | Se configuran `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy`. Faltan: `Content-Security-Policy`, `Strict-Transport-Security` (HSTS), `Permissions-Policy` y `X-Permitted-Cross-Domain-Policies`. |
| **Recomendacion** | Agregar al menos `Strict-Transport-Security: max-age=31536000; includeSubDomains` para forzar HTTPS. Los demas headers son recomendados por OWASP pero menos criticos para una API REST sin frontend servido desde el mismo origen. |

### SEC-11 — INFORMATIVO: Anthropic client initialized at module level with API key

| Campo | Detalle |
|---|---|
| **Severidad** | Informativo |
| **Ubicacion** | `proyecto/src/backend/services/chat_service.py:16-17` |
| **Descripcion** | `settings = get_settings()` y `client = AsyncAnthropic(api_key=settings.anthropic_api_key)` se ejecutan a nivel de modulo al importar. Si la API key cambia en runtime (rotacion), el cliente sigue usando la key vieja hasta reiniciar el proceso. |
| **Recomendacion** | Patron menor. Usar lazy initialization o un factory para el cliente si se necesita rotacion de keys en runtime. Para el contexto actual (TFM), es aceptable. |

### SEC-12 — INFORMATIVO: Exception silencing in _save_chat and get_session_fallback

| Campo | Detalle |
|---|---|
| **Severidad** | Informativo |
| **Ubicacion** | `proyecto/src/backend/services/chat_service.py:185-193` y `proyecto/src/backend/db/session.py:24-32` |
| **Descripcion** | `_save_chat` captura todas las excepciones con `except Exception: pass`, silenciando errores de persistencia del chat. `get_session_fallback` devuelve `None` en caso de error de conexion a BD. Si la BD falla, el historial de chat se pierde silenciosamente sin que nadie lo sepa. |
| **Recomendacion** | Agregar `logger.warning()` o `logger.exception()` en los bloques `except` para registrar fallos de persistencia. Mantener el patron de no-crash pero hacer los fallos observables. |

### SEC-13 — INFORMATIVO: Path parameters (portfolio_id, asset_id, alert_id) not validated as UUID

| Campo | Detalle |
|---|---|
| **Severidad** | Informativo |
| **Ubicacion** | `proyecto/src/backend/api/portfolios.py` (multiples endpoints), `proyecto/src/backend/api/alerts.py:34` |
| **Descripcion** | Los parametros de ruta `portfolio_id`, `asset_id` y `alert_id` se definen como `str`, no como `UUID`. Cualquier string se acepta y se pasa directamente a las queries SQL parametrizadas. |
| **Vector de explotacion** | No es explotable porque los valores se pasan como parametros bind, no interpolados. Sin embargo, aceptar strings arbitrarios genera queries innecesarias a la BD que siempre devuelven 404 para IDs no-UUID. |
| **Recomendacion** | Cambiar el tipo de parametro a `uuid.UUID` en las firmas de los endpoints para obtener validacion automatica de formato (FastAPI devuelve 422 para UUIDs invalidos sin llegar a la BD). |

## Resumen

| Severidad | Cantidad | IDs |
|---|---|---|
| Critico | 1 | SEC-01 |
| Alto | 3 | SEC-02, SEC-03, SEC-04 |
| Medio | 5 | SEC-05, SEC-06, SEC-07, SEC-08, SEC-09 |
| Informativo | 4 | SEC-10, SEC-11, SEC-12, SEC-13 |
| **Total** | **13** | |

## Decision de veredicto

**FAIL** — El hallazgo SEC-01 (SQL injection pattern) es de severidad Critica. Aunque actualmente esta mitigado por Pydantic, el patron es un anti-patron reconocido que debe corregirse antes de cualquier despliegue. Los 3 hallazgos de severidad Alta (SEC-02, SEC-03, SEC-04) tambien bloquean GATE 2 segun `pipelines/feature-dev.md`.

**Criterio:** Cualquier hallazgo CRITICO o ALTO bloquea GATE 2. Se requiere correccion por parte del developer (sub-ciclo pasos 13-13b del pipeline) y re-auditoria posterior.

### Prioridad de correccion sugerida

1. **SEC-01** — Whitelist de columnas en update_portfolio/update_asset (Critico)
2. **SEC-02** — Cambiar `debug: bool = False` por defecto (Alto)
3. **SEC-03** — Mensaje de error generico en chat_service (Alto)
4. **SEC-06** — Validacion de inputs en ChatRequest y AlertCreate (Medio)
5. **SEC-08** — Fail-fast si SUPABASE_JWT_SECRET no esta configurada (Medio)
6. **SEC-09** — Aplicar slowapi a endpoints criticos (Medio)
7. **SEC-05** — Mejorar rate limiting de guests (Medio)
8. **SEC-04** — Documentar riesgo de Finnhub token en URL (Alto — mitigado si SEC-02 se corrige)
9. **SEC-07** — Crear .env.template (Medio)
10. **SEC-10 a SEC-13** — Mejoras informativas (no bloquean)
