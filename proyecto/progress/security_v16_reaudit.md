# Security review — feature F-011 (v1.6 refactorization) — RE-AUDIT

> Agente: security-auditor · Fecha: 2026-06-30
> Plantilla: `.harness/templates/proyecto/report-security.md.template`
> Chat: `PASS -> progress/security_v16_reaudit.md`

---
feature_id: F-011
evaluator: security-auditor
verdict: PASS
spec_file: N/A (retroactive audit, no formal spec)
---

**Veredicto:** PASS (todos los hallazgos Criticos y Altos resueltos)

## Escaneos Tanda B (automaticos)

| Escaneo | Resultado | Notas |
|---|---|---|
| Secretos | N/A | Re-auditoria — verificacion manual de fixes |
| Audit deps | N/A | Sin cambios en dependencias desde auditoria inicial |
| SAST | N/A | Revision manual de codigo |

## Verificacion de hallazgos originales

### SEC-01 — CRITICO: SQL injection via dynamic column names — RESOLVED

| Campo | Detalle |
|---|---|
| **Status** | **RESOLVED** |
| **Ubicacion** | `proyecto/src/backend/services/portfolio_crud_service.py:87-88` |
| **Verificacion** | Se han anadido las whitelists `PORTFOLIO_UPDATE_FIELDS = {"name", "description", "currency", "benchmark"}` (linea 87) y `ASSET_UPDATE_FIELDS = {"quantity", "avg_buy_price", "notes"}` (linea 88). En `update_portfolio` (linea 93), se aplica filtrado: `fields = {k: v for k, v in fields.items() if k in PORTFOLIO_UPDATE_FIELDS}` ANTES de interpolar en SQL. En `update_asset` (linea 219), se aplica filtrado analogo: `fields = {k: v for k, v in fields.items() if k in ASSET_UPDATE_FIELDS}`. Los nombres de columna que llegan al f-string estan ahora restringidos a un conjunto fijo y conocido. |
| **Evaluacion** | Fix correcto. La whitelist elimina el riesgo de inyeccion de columnas arbitrarias incluso si en el futuro se cambia la configuracion de Pydantic. El patron ahora es seguro por diseno (defense in depth). |

### SEC-02 — ALTO: Debug mode habilitado por defecto — RESOLVED

| Campo | Detalle |
|---|---|
| **Status** | **RESOLVED** |
| **Ubicacion** | `proyecto/src/backend/core/config.py:9` |
| **Verificacion** | `debug: bool = False` confirmado en linea 9. El valor por defecto es ahora `False`, lo que desactiva `echo=True` en SQLAlchemy (`db/session.py:8`) y los stack traces detallados de FastAPI en produccion. Solo se activa con `DEBUG=true` explicito en variables de entorno. |

### SEC-03 — ALTO: Error message leaks internal exception details — RESOLVED

| Campo | Detalle |
|---|---|
| **Status** | **RESOLVED** |
| **Ubicacion** | `proyecto/src/backend/services/chat_service.py:268-270` |
| **Verificacion** | El bloque except ahora es: `except Exception: logger.exception("Error generating chat response")` seguido de `reply = "Error al procesar tu mensaje. Intentalo de nuevo."`. El mensaje generico se devuelve al usuario. Los detalles de la excepcion se registran via `logger.exception()` (que incluye traceback completo en logs del servidor) sin exponerlos al cliente. |

### SEC-04 — ALTO: Finnhub API key exposed in URL logging — RESOLVED

| Campo | Detalle |
|---|---|
| **Status** | **RESOLVED** |
| **Ubicacion** | `proyecto/src/backend/services/finnhub_client.py:6` |
| **Verificacion** | Se ha anadido `logging.getLogger("httpx").setLevel(logging.WARNING)` en linea 6, a nivel de modulo. Esto impide que httpx registre las URLs de peticiones en niveles INFO/DEBUG, donde se incluiria el parametro `token` de Finnhub. Combinado con SEC-02 (`debug=False` por defecto), el riesgo de exposicion de la API key en logs es ahora minimo. |

### SEC-05 — MEDIO: Guest rate limiting con defaultdict en memoria — RESOLVED

| Campo | Detalle |
|---|---|
| **Status** | **RESOLVED** |
| **Ubicacion** | `proyecto/src/backend/api/chat.py:4,19` |
| **Verificacion** | `defaultdict` ha sido reemplazado por `TTLCache(maxsize=10000, ttl=86400)` de la libreria `cachetools` (importado en linea 4, instanciado en linea 19). El TTLCache auto-expira entradas despues de 86400 segundos (24 horas), eliminando el riesgo de crecimiento de memoria sin limite. Ademas, `maxsize=10000` limita el numero de IPs tracked. Nota: sigue siendo in-memory (se pierde al reiniciar), pero esto es aceptable para un TFM en Render free tier. El riesgo residual es bajo. |

### SEC-06 — MEDIO: Missing input validation en schemas — RESOLVED

| Campo | Detalle |
|---|---|
| **Status** | **RESOLVED** |
| **Ubicacion** | `proyecto/src/backend/schemas/chat.py` (archivo completo) |
| **Verificacion** | Todas las validaciones solicitadas han sido implementadas: (1) `ChatMessage.role` ahora usa `Literal["user", "assistant"]` (linea 8) — impide roles arbitrarios como "system". (2) `ChatRequest.message` tiene `max_length=2000` (linea 13) — previene mensajes gigantes. (3) `AlertCreate.symbol` tiene `max_length=20` y `pattern=r"^[A-Za-z0-9\.\-\^]+$"` (linea 23) — restringe a caracteres alfanumericos y simbolos validos de ticker. (4) `AlertCreate.threshold` tiene `ge=0, le=1_000_000_000` (linea 25) — acota el rango a valores razonables. |

### SEC-07 — MEDIO: No .env.template — RESOLVED

| Campo | Detalle |
|---|---|
| **Status** | **RESOLVED** |
| **Ubicacion** | `proyecto/src/backend/.env.template` |
| **Verificacion** | El fichero existe y contiene las variables clave: `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_JWT_SECRET`, `FINNHUB_API_KEY`, `ANTHROPIC_API_KEY`, `DEBUG=false`. Todos los valores son placeholders vacios excepto `DEBUG=false` (valor por defecto seguro). El `.gitignore` raiz tiene la regla `!.env.template` (linea 10) que permite trackear este fichero. |

### SEC-08 — MEDIO: Silent start without JWT secret — RESOLVED

| Campo | Detalle |
|---|---|
| **Status** | **RESOLVED** |
| **Ubicacion** | `proyecto/src/backend/main.py:32-33` |
| **Verificacion** | En la funcion `lifespan`, lineas 32-33: `if not settings.supabase_jwt_secret: print("[lifespan] WARNING: SUPABASE_JWT_SECRET not configured — auth endpoints will fail")`. El warning se emite al arranque si la variable no esta configurada. Se utiliza `print` en vez de `logger.warning()`, lo cual es aceptable dado que durante el lifespan el logging puede no estar completamente configurado. El arranque ya no es silencioso ante la ausencia de JWT secret. |

### SEC-09 — MEDIO: slowapi not applied to endpoints — RESOLVED

| Campo | Detalle |
|---|---|
| **Status** | **RESOLVED** |
| **Ubicacion** | `proyecto/src/backend/api/chat.py:39`, `proyecto/src/backend/api/portfolios.py:151,166` |
| **Verificacion** | Se han aplicado decoradores `@limiter.limit()` a los endpoints criticos: (1) `chat` endpoint: `@limiter.limit("30/minute")` (chat.py:39). (2) `stress_test` endpoint: `@limiter.limit("10/minute")` (portfolios.py:151). (3) `rebalance` endpoint: `@limiter.limit("10/minute")` (portfolios.py:166). El handler global de `RateLimitExceeded` ya estaba registrado en `main.py:55`. Los tres endpoints mas costosos computacionalmente ahora tienen rate limiting via slowapi. |

### SEC-10 — INFORMATIVO: Security headers incompletos — NOT REQUIRED / UNCHANGED

| Campo | Detalle |
|---|---|
| **Status** | No requerido para GATE 2 |
| **Verificacion** | Los headers `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy` siguen presentes (main.py:69-71). HSTS y CSP siguen ausentes. Aceptable para contexto TFM: HSTS se gestiona mejor a nivel de reverse proxy (Render/Cloudflare). |

### SEC-11 — INFORMATIVO: Anthropic client initialized at module level — NOT REQUIRED / UNCHANGED

| Campo | Detalle |
|---|---|
| **Status** | No requerido para GATE 2 |
| **Verificacion** | `settings = get_settings()` y `client = AsyncAnthropic(...)` siguen a nivel de modulo (chat_service.py:19-20). Aceptable para contexto TFM. |

### SEC-12 — INFORMATIVO: Exception silencing in _save_chat — NOT REQUIRED / UNCHANGED

| Campo | Detalle |
|---|---|
| **Status** | No requerido para GATE 2 |
| **Verificacion** | `_save_chat` sigue usando `except Exception: pass` sin logging (chat_service.py:195-196). `get_session_fallback` sigue devolviendo `None` en error (db/session.py:31-32). Riesgo bajo; pattern de no-crash aceptable para TFM. |

### SEC-13 — INFORMATIVO: Path parameters not validated as UUID — NOT REQUIRED / UNCHANGED

| Campo | Detalle |
|---|---|
| **Status** | No requerido para GATE 2 |
| **Verificacion** | `portfolio_id`, `asset_id` y `alert_id` siguen como `str` en las firmas de endpoints. No explotable porque los valores se pasan como bind parameters. Mejora futura recomendada. |

## Nuevos hallazgos introducidos por los fixes

Se ha revisado el codigo modificado buscando regresiones o nuevos vectores. No se han identificado nuevos hallazgos de seguridad.

Observaciones menores sobre los fixes:

1. **TTLCache maxsize (SEC-05 fix):** El `maxsize=10000` en `TTLCache` es adecuado. Si se superan 10000 IPs unicas en 24h, las entradas mas antiguas se eviccionan automaticamente (politica LRU), lo que podria permitir a un atacante reiniciar su contador si hay alta concurrencia de IPs unicas. Riesgo negligible en contexto TFM.

2. **print vs logger.warning (SEC-08 fix):** El warning de JWT secret usa `print()` en vez de `logger.warning()`. Funcional pero no idomatic. No es un hallazgo de seguridad.

## Resumen

| Severidad | Original | Resueltos | Pendientes |
|---|---|---|---|
| Critico | 1 | 1 | 0 |
| Alto | 3 | 3 | 0 |
| Medio | 5 | 5 | 0 |
| Informativo | 4 | 0 (no requeridos) | 4 (aceptados) |
| **Total** | **13** | **9** | **4 informativos** |

## Decision de veredicto

**PASS** — Todos los hallazgos de severidad Critica (1) y Alta (3) han sido resueltos correctamente. Los 5 hallazgos de severidad Media tambien han sido resueltos. Los 4 hallazgos Informativos permanecen sin cambio, lo cual es aceptable ya que no bloquean GATE 2.

No se han introducido nuevos hallazgos de seguridad con los fixes aplicados. Los fixes son correctos, proporcionan defense-in-depth, y no introducen regresiones.

**Criterio GATE 2:** 0 hallazgos Criticos + 0 hallazgos Altos sin resolver = **PASS**.
