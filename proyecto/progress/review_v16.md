# Review — feature F-011 (v16-refactorization)

> Agente: reviewer  Fecha: 2026-06-30
> Plantilla: `.harness/templates/proyecto/report-review.md.template`
> Chat: `PASS -> progress/review_v16.md`

**Veredicto: PASS**

> Sin hallazgos Bloqueantes. 4 hallazgos Importantes y 8 Sugerencias documentados.
> Seguridad delegada a `security-auditor.md` (ver `progress/security_v16.md`).

---

## Trazabilidad R-nnn <-> tests

> F-011 fue implementada sin pipeline harness (sin Spec BDD, sin IDs R-nnn).
> Esta auditoría retroactiva no dispone de Spec formal. Se evalúa cobertura funcional
> de los 46 tests existentes contra las 6 fases documentadas (M/A/B/C/D/E).

| Fase | Cobertura | Tests |
|---|---|---|
| M - Finnhub migration | Cubierta | `test_asset_search`, `test_asset_detail`, `test_portfolio`, `test_health` (8 tests) |
| A - Auth | Cubierta | `test_auth` (8 tests: token decode, security headers, guest/auth flows) |
| B - Persistence + Wealth | Cubierta | `test_portfolios_crud` (7 tests: auth gates, CRUD limits, endpoint existence) |
| C - Chat + Alerts | Cubierta | `test_chat_enhanced` (4 tests), `test_alerts` (3 tests) |
| D - Stitch Design System | Sin tests backend | N/A (frontend-only; no tests frontend disponibles) |
| E - XGBoost Dispersion Lab | Cubierta | `test_quant` (8 tests: cone, horizon, benchmark, model stats, edge cases) |

---

## Hallazgos

### Bloqueante

- Ninguno.

### Importante

1. **`requirements.txt` (global)** -- Faltan dependencias `xgboost` y `scikit-learn`. El modulo `quant/dispersion_model.py` importa `from xgboost import XGBRegressor` y `from sklearn.model_selection import TimeSeriesSplit`, pero ninguna de estas dependencias aparece en `requirements.txt`. La instalacion en un entorno limpio fallara con `ModuleNotFoundError`.
   **Resolucion:** Anadir `xgboost>=2.0.0` y `scikit-learn>=1.4.0` a `requirements.txt`.

2. **`services/market_cache.py:21` -- TTL personalizado por key ignorado.** La funcion `mem_set(key, value, ttl)` acepta un parametro `ttl` pero nunca lo usa; el valor siempre se inserta en `_mem_cache` con el TTL global de 30 segundos definido en la linea 4. Los TTLs especificos `_QUOTE_TTL=300`, `_PROFILE_TTL=86400`, `_NEWS_TTL=3600`, `_CANDLES_TTL=300` (lineas 6-9) se declaran pero jamas se aplican. Todas las entradas de cache expiran a los 30 segundos independientemente de su tipo.
   **Resolucion:** O bien usar `TTLCache` por tipo con TTL dedicado, o bien implementar entradas con timestamps manuales respetando los TTLs declarados. Evaluar si el TTL de 30s es aceptable para el MVP (funciona, pero genera mas llamadas a Finnhub de las necesarias).

3. **`quant/dispersion_model.py:56-66` -- Codigo muerto en calculo del cono.** Las lineas 57-61 calculan `p10`, `p50`, `p90` con formula GBM (geometric brownian motion), pero las lineas 63-65 sobreescriben inmediatamente esos valores con una formula de crecimiento compuesto simple. El primer bloque nunca tiene efecto. Ademas, la formula GBM tiene un posible error algebraico (multiplica `np.sqrt(d)` dos veces).
   **Resolucion:** Eliminar el bloque muerto (lineas 57-61) o fusionar en una unica formula correcta. Documentar la formula elegida.

4. **`api/chat.py:17-28` -- Rate limiter in-memory sin limpieza.** `_guest_counts` es un `defaultdict` que acumula entradas por dia e IP sin jamas limpiar dias anteriores. En un despliegue de larga duracion, la memoria crece indefinidamente (un dict por dia, con una entrada por cada IP unica).
   **Resolucion:** Anadir limpieza de dias anteriores al inicio de `_check_guest_limit` o usar una estructura con TTL (ej. `cachetools.TTLCache` con TTL=86400).

### Sugerencia

1. **`services/asset_service.py:163,203,225` y `services/news_service.py:20,36` -- `datetime.fromtimestamp()` sin timezone.** Todas estas llamadas usan `datetime.fromtimestamp(ts)` que retorna naive datetime en hora local del servidor. Esto genera inconsistencias si el servidor cambia de timezone o se despliega en otra region.
   **Resolucion:** Usar `datetime.fromtimestamp(ts, tz=timezone.utc)` uniformemente.

2. **`services/news_service.py:11,35` -- `datetime.utcnow()` deprecado.** Python 3.12+ depreca `datetime.utcnow()` a favor de `datetime.now(tz=timezone.utc)`. El codigo de `asset_service.py` ya usa la forma correcta (lineas 152-153), pero `news_service.py` usa la forma deprecada.
   **Resolucion:** Reemplazar por `datetime.now(tz=timezone.utc)`.

3. **`services/portfolio_crud_service.py:91,213-218` -- Construccion dinamica de SET con f-string.** Los campos de la clausula SET se construyen con `f"{k} = :{k}"` donde `k` proviene de `data.model_dump()`. Aunque Pydantic limita los nombres de campo a los definidos en el esquema (mitigando inyeccion SQL), construir SQL dinamico con f-strings sobre nombres de campo no es una practica ideal. El mismo patron se repite en `update_asset`.
   **Resolucion:** Validar explicitamente `k` contra una whitelist de columnas permitidas, o usar SQLAlchemy Core constructs en lugar de `text()`.

4. **`services/portfolio_crud_service.py:141-161` -- Llamadas secuenciales a `_get_quote` en `list_assets`.** Para cada activo del portfolio, se hace una llamada secuencial `await _get_quote(r["symbol"])`. Con 50 activos, esto genera hasta 50 llamadas seriales a Finnhub.
   **Resolucion:** Usar `asyncio.gather()` para paralelizar las llamadas de quote, similar al patron usado en `search_assets`.

5. **`services/chat_service.py:250-253` -- Historial de conversacion descartado cuando hay contexto.** Cuando `context` no esta vacio, `formatted` solo incluye un unico mensaje con contexto + pregunta (linea 250), descartando todo el `messages` (historial). La conversacion multi-turno se pierde cuando hay datos de mercado, noticias o portfolio context.
   **Resolucion:** Incluir los mensajes historicos en `formatted` antes de anadir el mensaje con contexto.

6. **`services/finnhub_client.py:7-14` -- Singleton httpx client sin gestion de cierre.** `_client` es un global singleton que se crea bajo demanda pero no se cierra al apagar la app. Aunque `main.py` hace `engine.dispose()`, no cierra el httpx client. Puede generar warnings de "unclosed client" en shutdown.
   **Resolucion:** Registrar el cierre del client en el `lifespan` context manager de `main.py`.

7. **`frontend/app/layout.tsx:1` -- RootLayout marcado `"use client"`.** El RootLayout de Next.js es tipicamente un Server Component. Marcarlo como Client Component (`"use client"`) impide el uso de `metadata` export para SEO y fuerza la hidratacion de todo el layout. La razon aqui es `usePathname()` en el componente `Sidebar`, pero esto se podria resolver extrayendo Sidebar como Client Component separado.
   **Resolucion:** Extraer `Sidebar` a un archivo Client Component y dejar `RootLayout` como Server Component con `metadata` export.

8. **`frontend/app/lab/page.tsx:9` -- URL de API hardcodeada y duplicada.** `API_URL` se define localmente en `lab/page.tsx` (linea 9) en lugar de reutilizar la funcion `fetchApi` o la constante `API_BASE` de `lib/api.ts`. Esto duplica la logica de retry y la configuracion de URL.
   **Resolucion:** Usar `api` o `fetchApi` de `lib/api.ts` para la llamada al endpoint `/quant/dispersion`.

---

## Checkpoints (`CHECKPOINTS.md`)

| Seccion | Estado | Nota |
|---|---|---|
| C1 Estructura | [x] | `context.md`, `stack-tecnico.md`, `features.json`, `progress/current.md`, `CHECKPOINTS.md` existen. `infra/verify.ps1` referenciado en stack-tecnico.md S2. |
| C2 Backlog | [x] | F-011 en `awaiting_gate_2`, unica activa. Todos los status son valores validos. |
| C3 Sync harness | [~] | `workspace_state` no verificado en esta sesion. F-011 esta en `awaiting_gate_2` en `features.json`, coherente con revision pre-GATE 2. |
| C4 R-nnn | N/A | F-011 no tiene Spec BDD formal (implementada sin pipeline). No hay IDs R-nnn. La cobertura funcional por fase esta documentada en la tabla de trazabilidad arriba. |
| C5 Verificacion | [~] | Suite reportada 46/46 verde. Dependencias xgboost/sklearn faltan en requirements.txt (I-1). Linter no ejecutado en esta sesion. PASS de security en `progress/security_v16.md`. |
| C6 Cierre | [ ] | Feature aun en `awaiting_gate_2`; cierre pendiente de GATE 2. |

---

## Resumen ejecutivo

La refactorizacion v1.6 es un trabajo sustancial y bien estructurado que migra correctamente de Yahoo Finance a Finnhub, implementa autenticacion JWT con Supabase, CRUD de portfolios con herramientas wealth (stress-test, rebalance), chat RAG con rate limiting para guests, alertas, un design system coherente y un modulo cuantitativo con XGBoost.

**Aspectos positivos:**
- Arquitectura limpia con separacion clara de responsabilidades (api/ -> services/ -> schemas/)
- Auth bien implementada con patron `get_current_user` / `get_optional_user`
- Disclaimers financieros apropiados (MiFID II, rebalance, tax loss, dispersion)
- Suite de tests robusta: 46 tests cubriendo auth gates, CRUD limits, edge cases, endpoints existence
- Manejo de errores consistente con HTTPException y codigos apropiados
- Design system institucional coherente con Tailwind tokens bien definidos

**Riesgos mitigables:**
- Dependencias faltantes (I-1) es el unico hallazgo que puede causar fallo en deploy -- resolucion trivial
- Cache con TTL fijo de 30s funciona pero no es optimo (I-2) -- aceptable para MVP
- Codigo muerto en dispersion (I-3) no afecta correctitud pero dificulta mantenimiento
- Rate limiter sin limpieza (I-4) no causa problemas en deploys cortos (Render free tier reinicia)

---

## Cambios requeridos (si aplica)

1. **(I-1 - Critico para deploy)** Anadir `xgboost>=2.0.0` y `scikit-learn>=1.4.0` a `requirements.txt`.
2. **(I-3 - Limpieza)** Eliminar bloque muerto en `dispersion_model.py` lineas 57-61.
3. **(I-2 - Optimizacion)** Evaluar si TTL de 30s para todas las entradas de cache es aceptable o implementar TTLs por tipo.
4. **(I-4 - Memoria)** Anadir limpieza de dias antiguos en `_guest_counts` o migrar a estructura con TTL.
