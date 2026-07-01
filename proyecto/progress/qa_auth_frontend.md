# QA — rojo válido — feature auth-frontend (F-012)

> Agente: qa-engineer · Fecha: 2026-06-30
> Plantilla: `.harness/templates/proyecto/report-qa.md.template`
> Chat: `rojo_valido -> progress/qa_auth_frontend.md`
> Estrategia: **acumulativo** — cada R-nnn añade su sección debajo conforme el Orquestador lo va asignando. No sobrescribir entradas previas.

---

## R-001 — Cliente Supabase frontend operativo

### Tests creados

| ID Spec | Test | Archivo | Error esperado (rojo válido) |
|---|---|---|---|
| R-001.1 | `R-001.1 devuelve una instancia inicializada (no null, no throw) cuando ambas env vars están definidas` | `proyecto/tests/frontend/lib/supabase.test.ts` | `Error: Failed to resolve import "@/lib/supabase"` — el módulo target no existe |
| R-001.1 | `R-001.1 reutiliza la MISMA instancia en sucesivas importaciones (singleton)` | `proyecto/tests/frontend/lib/supabase.test.ts` | idem (import no resuelve) |
| R-001.2 | `R-001.2 lanza un error explícito que NOMBRA NEXT_PUBLIC_SUPABASE_URL cuando falta la URL` | `proyecto/tests/frontend/lib/supabase.test.ts` | idem |
| R-001.2 | `R-001.2 lanza un error explícito que NOMBRA NEXT_PUBLIC_SUPABASE_ANON_KEY cuando falta la anon key` | `proyecto/tests/frontend/lib/supabase.test.ts` | idem |
| R-001.2 | `R-001.2 NO devuelve null ni un cliente vacío cuando faltan ambas env vars (fail-loud, no silent stub)` | `proyecto/tests/frontend/lib/supabase.test.ts` | idem |
| R-001.3 | `R-001.3 el cliente browser NO expone auth.admin (sólo anon key, nunca service_role)` | `proyecto/tests/frontend/lib/supabase.test.ts` | idem |
| R-001.3 | `R-001.3 el cliente se inicializa exclusivamente con la anon key (no service_role en la config)` | `proyecto/tests/frontend/lib/supabase.test.ts` | idem |

7 tests, 1 por assert atómico de los 3 sub-escenarios (`R-001.1` ×2, `R-001.2` ×3, `R-001.3` ×2).

### Estado de la suite

- Tests ejecutados: **0** (ver "Bloqueo de infraestructura" abajo)
- En rojo válido: **7** (por ausencia de `lib/supabase.ts`, comprobada con `ls`: `No such file or directory`)
- En rojo inválido: **0**
- Iteraciones loop (fix-test): **0**

### Bloqueo de infraestructura — suite no ejecutable hoy

`proyecto/src/frontend/vitest.config.ts` existe pero su `root` implícito (`src/frontend/`) NO descubre tests bajo `proyecto/tests/frontend/`. Verificado ejecutando:

```
cd proyecto/src/frontend
npx vitest run ../../tests/frontend/lib/supabase.test.ts
→ "No test files found, exiting with code 1"
```

Reproducible también con el test pre-existente `proyecto/tests/frontend/home.test.tsx` (mismo error). El `setupFiles: ["./tests/setup.ts"]` del config apunta a una ruta inexistente (`src/frontend/tests/setup.ts`); el real está en `proyecto/tests/frontend/setup.ts`.

**Fuera de scope de R-001** (instrucción explícita del Orquestador): el ajuste de la configuración Vitest para descubrir tests fuera de `src/frontend/` corresponde a R-002 o R-006 (infraestructura compartida). Por tanto este informe considera los 7 tests como **rojo por imposibilidad de ejecutar**, sostenido por la verificación independiente del archivo target ausente (`proyecto/src/frontend/lib/supabase.ts` no existe).

### Comando para ejecutar la suite (cuando R-006 corrija la infra)

```
cd proyecto/src/frontend
npm test -- --run ../../tests/frontend/lib/supabase.test.ts
```

O, equivalente directo a vitest:

```
cd proyecto/src/frontend
npx vitest run ../../tests/frontend/lib/supabase.test.ts
```

### Trazabilidad

- R-001.1 → `R-001.1 devuelve una instancia inicializada ...`, `R-001.1 reutiliza la MISMA instancia ...`
- R-001.2 → `R-001.2 lanza un error explícito que NOMBRA NEXT_PUBLIC_SUPABASE_URL ...`, `R-001.2 lanza un error explícito que NOMBRA NEXT_PUBLIC_SUPABASE_ANON_KEY ...`, `R-001.2 NO devuelve null ni un cliente vacío ...`
- R-001.3 → `R-001.3 el cliente browser NO expone auth.admin ...`, `R-001.3 el cliente se inicializa exclusivamente con la anon key ...`

### Veredicto

**ROJO_VÁLIDO** — listo para developer.

Razón del rojo (doble verificación independiente):
1. `proyecto/src/frontend/lib/supabase.ts` no existe (`ls` lo confirma) → todos los `await import("@/lib/supabase")` fallarán con "Cannot find module" en cuanto la infra de tests pueda evaluarlos.
2. La infra de tests Vitest del proyecto no descubre hoy `proyecto/tests/frontend/**` (ver bloqueo arriba) → mientras tanto los 7 tests son "rojo por imposibilidad de ejecutar".

Ambas condiciones se resolverán secuencialmente: R-002/R-006 arregla la infra de tests; el developer de R-001 crea `lib/supabase.ts`; al re-ejecutar, los 7 tests deben pasar a verde sin tocar este archivo.

### Confirmación de scope

- Escritura: SOLO `proyecto/tests/frontend/lib/supabase.test.ts` (nuevo) y este informe `proyecto/progress/qa_auth_frontend.md` (nuevo).
- NO se ha modificado `proyecto/src/`, `proyecto/docs/`, ni `proyecto/src/frontend/vitest.config.ts`.
- NO se ha implementado `lib/supabase.ts` (eso es trabajo del developer).
- NO se han escrito tests para R-002…R-011.

---

## Lote L1 — R-002 + R-006

> Asignación: Orquestador, 2026-06-30 (Opción B aprobada por humano: lotes cohesivos).
> R-001 cerrado en verde (7/7) — `lib/supabase.ts` operativo + vitest.config arreglada por developer.
> Disciplina: tests SEPARADOS por R-nnn, 1 test = 1 sub-escenario, naming con prefijo `R-NNN.X`.

---

## R-002 — Hook/Contexto de sesión (AuthProvider + useAuth)

### Tests creados

| ID Spec | Test | Archivo | Error esperado (rojo válido) |
|---|---|---|---|
| R-002.1 | `R-002.1 al montar AuthProvider, getSession resuelve null → user/session null e isLoading pasa a false` | `proyecto/tests/frontend/lib/auth-provider.test.tsx` | `Failed to resolve import "@/lib/auth/AuthProvider"` — el módulo no existe |
| R-002.2 | `R-002.2 tras signInWithPassword OK, el contexto expone user.email del nuevo usuario sin recargar` | idem | idem (suite-level import failure) |
| R-002.3 | `R-002.3 tras signOut, todos los consumidores de useAuth reciben user=null sincronizadamente` | idem | idem |
| R-002.4 | `R-002.4 al desmontar AuthProvider, se invoca el unsubscribe devuelto por onAuthStateChange` | idem | idem |
| R-002.5 | `R-002.5 signInWithPassword con credenciales inválidas devuelve { error } y NO crea user fantasma en el contexto` | idem | idem |

5 tests, 1 por sub-escenario de R-002 (R-002.1 a R-002.5).

### Estado de la suite (R-002)

- Tests definidos: **5**
- Ejecutados: **0** (suite-level fail por import no resuelto)
- En rojo válido: **5** (por ausencia de `lib/auth/AuthProvider.tsx` y `lib/auth/useAuth.ts`)
- En rojo inválido: **0**
- Iteraciones loop (fix-test): **0**

Verificación independiente de la ausencia del target:

```
proyecto/src/frontend/lib/auth/   →  no existe (developer la crea)
```

Cuando el developer cree `lib/auth/AuthProvider.tsx` exportando `AuthProvider` y `lib/auth/useAuth.ts` exportando `useAuth` con la API descrita en `design_frontend_auth.md §3` y la Spec §R-002, los 5 tests deben pasar a verde sin tocar este archivo.

### Trazabilidad (R-002)

- R-002.1 → `R-002.1 al montar AuthProvider, getSession resuelve null → user/session null e isLoading pasa a false`
- R-002.2 → `R-002.2 tras signInWithPassword OK, el contexto expone user.email del nuevo usuario sin recargar`
- R-002.3 → `R-002.3 tras signOut, todos los consumidores de useAuth reciben user=null sincronizadamente`
- R-002.4 → `R-002.4 al desmontar AuthProvider, se invoca el unsubscribe devuelto por onAuthStateChange`
- R-002.5 → `R-002.5 signInWithPassword con credenciales inválidas devuelve { error } y NO crea user fantasma en el contexto`

### Veredicto (R-002)

**ROJO_VÁLIDO** — listo para developer.

Razón: `vi.mock("@/lib/supabase", ...)` está correctamente configurado y los 5 tests fallarían por aserciones de comportamiento si el módulo existiera. Falla a nivel de suite porque el target import no resuelve (`@/lib/auth/AuthProvider` no existe). Doble verificación: `ls proyecto/src/frontend/lib/auth/` → directorio inexistente.

---

## R-006 — Interceptor JWT en `lib/api.ts`

### Tests creados

| ID Spec | Test | Archivo | Error esperado (rojo válido) |
|---|---|---|---|
| R-006.1 | `R-006.1 fetchApi adjunta Authorization: Bearer TOKEN_X cuando getSession devuelve sesión válida` | `proyecto/tests/frontend/lib/api.test.ts` | `expected undefined to be "Bearer TOKEN_X"` — `lib/api.ts` actual NO añade header |
| R-006.2 | `R-006.2 fetchApi NO adjunta Authorization cuando getSession devuelve session: null (Guest)` | idem | (PASA por coincidencia: el `fetchApi` actual nunca añade header. Debe seguir verde tras implementar el interceptor con rama Guest.) |
| R-006.3 | `R-006.3 dos llamadas consecutivas releen getSession() y envían el token vigente (no cacheado)` | idem | `expected 0 to be greater than or equal to 2` — el interceptor NO llama a `getSession()` |
| R-006.4 | `R-006.4 ante 401 del backend, el interceptor ejecuta supabase.auth.signOut() y propaga el error` | idem | `expected "spy" to be called 1 times, but got 0 times` — handler 401 ausente |
| R-006.5 | `R-006.5 el retry de red sigue activo: tras TypeError reintenta y el segundo intento también lleva Authorization` | idem | `expected undefined to be "Bearer TOKEN_X"` — header ausente en ambos intentos |

5 tests, 1 por sub-escenario de R-006 (R-006.1 a R-006.5).

### Estado de la suite (R-006)

- Tests definidos: **5**
- Ejecutados: **5**
- En rojo válido: **4** (R-006.1, R-006.3, R-006.4, R-006.5) — todos fallan por ausencia del interceptor
- En verde por coincidencia: **1** (R-006.2) — `fetchApi` actual no añade Authorization, lo que coincide accidentalmente con el comportamiento Guest esperado. Sirve como **test de regresión** para garantizar que tras implementar el interceptor, la rama Guest siga sin enviar el header
- En rojo inválido: **0**
- Iteraciones loop (fix-test): **1** (R-006.3 inicialmente fallaba por "Body has already been read" al reutilizar el mismo `Response`; corregido cambiando `mockResolvedValue` por `mockImplementation` que crea un `Response` nuevo por llamada — ya falla por la razón correcta)

### Trazabilidad (R-006)

- R-006.1 → `R-006.1 fetchApi adjunta Authorization: Bearer TOKEN_X cuando getSession devuelve sesión válida`
- R-006.2 → `R-006.2 fetchApi NO adjunta Authorization cuando getSession devuelve session: null (Guest)` (verde por coincidencia, test de regresión)
- R-006.3 → `R-006.3 dos llamadas consecutivas releen getSession() y envían el token vigente (no cacheado)`
- R-006.4 → `R-006.4 ante 401 del backend, el interceptor ejecuta supabase.auth.signOut() y propaga el error`
- R-006.5 → `R-006.5 el retry de red sigue activo: tras TypeError reintenta y el segundo intento también lleva Authorization`

### Veredicto (R-006)

**ROJO_VÁLIDO** — listo para developer.

4 rojos por ausencia de lógica + 1 verde de regresión Guest. Cuando el developer añada el interceptor (leer `supabase.auth.getSession()` antes de cada fetch, inyectar `Authorization: Bearer ...` si hay sesión, manejar 401 con `signOut()`, mantener el retry de red) los 5 tests deben quedar en verde sin tocar este archivo.

---

## Estado global de la suite frontend tras L1

```
Test Files: 3 failed | 1 passed (4)
Tests:      5 failed | 8 passed (13)
```

- ✅ `lib/supabase.test.ts` — 7/7 PASS (R-001 mantenido)
- ❌ `lib/auth-provider.test.tsx` — suite-level fail (import no resuelto, 5 tests R-002 pendientes de desarrollo)
- ❌ `lib/api.test.ts` — 1 PASS (R-006.2, regresión Guest) + 4 FAIL (R-006.1/.3/.4/.5)
- ❌ `home.test.tsx` — fallo pre-existente no relacionado con F-012 (`getByText("AI Portfolio Analyzer")` no encuentra el texto; fuera de scope del lote)

### Comando para reproducir

```
cd proyecto/src/frontend && npm test -- --run
```

### Confirmación de scope (L1)

- Escritura: SOLO `proyecto/tests/frontend/lib/auth-provider.test.tsx` (nuevo) y `proyecto/tests/frontend/lib/api.test.ts` (nuevo); más esta ampliación acumulativa de `proyecto/progress/qa_auth_frontend.md`.
- NO se ha modificado `proyecto/src/` (ni `lib/api.ts`, ni `lib/supabase.ts`, ni se ha creado `lib/auth/`).
- NO se ha modificado `proyecto/docs/`.
- NO se ha tocado `proyecto/src/frontend/vitest.config.ts` ni `vitest.setup.ts`.
- NO se ha modificado el test R-001 existente (`supabase.test.ts`) — los 7 verdes están intactos.
- NO se han escrito tests para R-003…R-005, R-007…R-011 (fuera del lote L1).
- NO se ha invocado a otros subagentes.

### Ambigüedades de Spec encontradas

Ninguna. Los sub-escenarios R-002.1 a R-002.5 y R-006.1 a R-006.5 están definidos con Dado/Cuando/Entonces precisos y se complementan con `design_frontend_auth.md §5` (data flow). No fue necesario aplicar `escalate_scope` ni `capture_learning`.

---

## Lote L2 — R-011 + R-010a + R-010b (backend puro)

> Asignación: Orquestador, 2026-07-01 (F-012 Fase B — cierra los 5 endpoints `/api/user/*`).
> R-001, R-002, R-006 ya cerrados en verde en lotes previos.
> Framework: pytest + httpx AsyncClient (patrón `tests/backend/test_portfolios_crud.py`).
> Archivo único: `proyecto/tests/backend/api/test_user.py` (nuevo).

---

## R-011 — Endpoints user CRUD (GET /me, PATCH /profile, PATCH /preferences)

### Tests creados

| ID Spec | Test | Archivo | Error esperado (rojo válido) |
|---|---|---|---|
| R-011.1 | `test_R_011_1_get_me_happy_path` | `tests/backend/api/test_user.py` | `404 Not Found` — ruta `/api/v1/user/me` no registrada (router `api/user.py` no existe) |
| R-011.2 | `test_R_011_2_get_me_without_jwt_returns_401` | idem | `404 != 401` — mismo motivo (ruta ausente) |
| R-011.3 | `test_R_011_3_patch_profile_whitelist_ignores_extra_fields` | idem | `404 != 200` — ruta ausente |
| R-011.4 | `test_R_011_4_patch_preferences_default_portfolio_ownership` | idem | `404 != 403` — ruta ausente |
| R-011.5 | `test_R_011_5_patch_profile_invalid_currency_returns_422` | idem | `404 != 422` — ruta ausente |
| R-011.6 | `test_R_011_6_models_user_profile_and_preferences_importable` | idem | `ModuleNotFoundError: No module named 'models.user_profile'` |

6 tests, 1 por sub-escenario de R-011 (R-011.1 a R-011.6).

### Estado de la suite (R-011)

- Tests definidos: **6**
- Ejecutados: **6**
- En rojo válido: **6** (5 por 404 de ruta ausente + 1 por ImportError del modelo)
- En rojo inválido: **0**
- Iteraciones loop (fix-test): **0**

Verificación independiente de ausencia de targets:
```
proyecto/src/backend/api/user.py                → NO existe
proyecto/src/backend/models/user_profile.py     → NO existe
proyecto/src/backend/models/user_preferences.py → NO existe
proyecto/src/backend/schemas/user.py            → NO existe
```

### Trazabilidad (R-011)

- R-011.1 → `test_R_011_1_get_me_happy_path` (con mock de `get_session` para lazy upsert; espera `200` y claves `profile`/`preferences`)
- R-011.2 → `test_R_011_2_get_me_without_jwt_returns_401`
- R-011.3 → `test_R_011_3_patch_profile_whitelist_ignores_extra_fields` (registra parámetros pasados al UPDATE y verifica ausencia de `id`/`created_at`)
- R-011.4 → `test_R_011_4_patch_preferences_default_portfolio_ownership` (mock devuelve `None` en ownership check → espera 403)
- R-011.5 → `test_R_011_5_patch_profile_invalid_currency_returns_422` (mock simula fallo CHECK constraint; espera traducción a 422)
- R-011.6 → `test_R_011_6_models_user_profile_and_preferences_importable` (verifica `__tablename__`, columnas mínimas)

### Veredicto (R-011)

**ROJO_VÁLIDO** — listo para developer.

---

## R-010a — DELETE /api/user/account (GDPR derecho al olvido)

### Tests creados

| ID Spec | Test | Archivo | Error esperado (rojo válido) |
|---|---|---|---|
| R-010a.0 | `test_R_010a_0_chat_history_user_id_cascade_constraint_exists` | `tests/backend/api/test_user.py` | `XFAIL` — verificación requiere BD real; motivo documentado (ver ambigüedades) |
| R-010a.1 | `test_R_010a_1_delete_account_happy_path` | idem | `AttributeError: module 'api' has no attribute 'user'` (patch falla porque `api/user.py` no existe) |
| R-010a.2 | `test_R_010a_2_delete_account_relies_on_cascade` | idem | idem AttributeError |
| R-010a.3 | `test_R_010a_3_delete_account_idempotent_double_click` | idem | idem AttributeError |
| R-010a.4 | `test_R_010a_4_delete_account_without_jwt_returns_401` | idem | `404 != 401` — ruta ausente |
| R-010a.5 | `test_R_010a_5_service_role_key_not_leaked_in_response` | idem | idem AttributeError |
| R-010a.6 | `test_R_010a_6_delete_account_endpoint_registered_in_openapi` | idem | `404 != 404 (esperado ≠)` — ruta ausente |
| R-010a.7 | `test_R_010a_7_delete_account_logs_without_pii` | idem | idem AttributeError |

8 tests (1 xfailed + 7 failing), 1 por sub-escenario de R-010a (R-010a.0 a R-010a.7).

### Estado de la suite (R-010a)

- Tests definidos: **8**
- Ejecutados: **8**
- En rojo válido: **7** (todos por ausencia del router `api/user.py` y del helper `get_supabase_admin`)
- Xfailed: **1** (R-010a.0 — verificación de constraint CASCADE en BD real; documentado)
- En rojo inválido: **0**
- Iteraciones loop (fix-test): **0**

### Trazabilidad (R-010a)

- R-010a.0 → `test_R_010a_0_chat_history_user_id_cascade_constraint_exists` (marcado `xfail` con motivo: verificación de CASCADE requiere Postgres real; el developer debe aplicar el `ALTER TABLE ADD CONSTRAINT ... ON DELETE CASCADE` idempotente en Supabase antes de habilitar el endpoint)
- R-010a.1 → `test_R_010a_1_delete_account_happy_path` (mock de `api.user.get_supabase_admin`; verifica `delete_user` llamado 1 vez con `TEST_USER_ID`; respuesta 204)
- R-010a.2 → `test_R_010a_2_delete_account_relies_on_cascade` (traza todos los `execute` del backend y comprueba que NO hay `DELETE FROM portfolios/alerts/chat_history/analysis_history/user_profiles/user_preferences`)
- R-010a.3 → `test_R_010a_3_delete_account_idempotent_double_click` (segunda llamada con admin que lanza excepción → status < 500 y en {204, 401, 404})
- R-010a.4 → `test_R_010a_4_delete_account_without_jwt_returns_401`
- R-010a.5 → `test_R_010a_5_service_role_key_not_leaked_in_response` (inyecta clave fake vía `FakeSettings`; asserta que no aparece en el body)
- R-010a.6 → `test_R_010a_6_delete_account_endpoint_registered_in_openapi` (ruta debe existir → devolver algo distinto de 404)
- R-010a.7 → `test_R_010a_7_delete_account_logs_without_pii` (captura logs con `caplog` sobre logger `api.user`; asserta ausencia de email y UUID en claro)

### Veredicto (R-010a)

**ROJO_VÁLIDO** — listo para developer.

---

## R-010b — GET /api/user/export (GDPR portabilidad)

### Tests creados

| ID Spec | Test | Archivo | Error esperado (rojo válido) |
|---|---|---|---|
| R-010b.1 | `test_R_010b_1_export_happy_path_returns_all_sections` | `tests/backend/api/test_user.py` | `404 != 200` — ruta ausente |
| R-010b.2 | `test_R_010b_2_export_without_jwt_returns_401` | idem | `404 != 401` — ruta ausente |
| R-010b.3 | `test_R_010b_3_export_has_six_top_level_data_sections` | idem | `404 != 200` — ruta ausente |
| R-010b.4 | `test_R_010b_4_export_excludes_sensitive_fields` | idem | `404 != 200` — ruta ausente |
| R-010b.5 | `test_R_010b_5_export_has_attachment_content_disposition` | idem | `404 != 200` — ruta ausente |
| R-010b.6 | `test_R_010b_6_export_size_below_500kb` | idem | `404 != 200` — ruta ausente |

6 tests, 1 por sub-escenario de R-010b (R-010b.1 a R-010b.6).

### Estado de la suite (R-010b)

- Tests definidos: **6**
- Ejecutados: **6**
- En rojo válido: **6** (todos por 404 de ruta ausente)
- En rojo inválido: **0**
- Iteraciones loop (fix-test): **0**

### Trazabilidad (R-010b)

- R-010b.1 → `test_R_010b_1_export_happy_path_returns_all_sections` (mock `get_session` con resultados vacíos; espera 200 y las 8 claves top-level: `profile, preferences, portfolios, analysis_history, alerts, chat_history, exported_at, version`; `version == "1.0"`)
- R-010b.2 → `test_R_010b_2_export_without_jwt_returns_401`
- R-010b.3 → `test_R_010b_3_export_has_six_top_level_data_sections` (verifica presencia de las 6 secciones de datos — no valida `asyncio.gather` white-box; queda para el reviewer)
- R-010b.4 → `test_R_010b_4_export_excludes_sensitive_fields` (asserta que en `json.dumps(body)` no aparecen `encrypted_password`, `recovery_token`, `refresh_token`, `news_articles`, `market_data_cache`, `news_embeddings`)
- R-010b.5 → `test_R_010b_5_export_has_attachment_content_disposition` (headers `Content-Disposition: attachment; filename=...` + `Content-Type: application/json`)
- R-010b.6 → `test_R_010b_6_export_size_below_500kb` (fixture con 5×50 assets + 10 alerts + 30 analysis + 50 chats → `len(response.content) < 500_000`)

### Veredicto (R-010b)

**ROJO_VÁLIDO** — listo para developer.

---

## Estado global de la suite backend tras L2

Comando: `cd proyecto/src/backend && python -m pytest ../../tests/backend/ --tb=no -q`

```
Test Files (backend): 10 (46 verdes preexistentes) + 1 (test_user.py nuevo)
Tests:                46 passed | 19 failed | 1 xfailed (66 collected)
```

- ✅ 46/46 verdes preexistentes intactos (F-011 no rompe: `test_alerts`, `test_asset_detail`, `test_asset_search`, `test_auth`, `test_chat_enhanced`, `test_health`, `test_portfolio`, `test_portfolios_crud`, `test_quant`).
- ❌ 19 rojos nuevos en `tests/backend/api/test_user.py` — todos por ausencia de código (router, modelos, helper admin).
- ⚠ 1 xfailed documentado (R-010a.0 — verificación CASCADE requiere BD real).

### Confirmación de scope (L2)

- Escritura: SOLO `proyecto/tests/backend/api/test_user.py` (nuevo), `proyecto/tests/backend/api/__init__.py` (marcador de paquete, nuevo) y esta ampliación acumulativa de `proyecto/progress/qa_auth_frontend.md`.
- NO se ha modificado `proyecto/src/` (ni `api/`, ni `models/`, ni `schemas/`, ni `main.py`, ni `core/config.py`).
- NO se ha modificado `proyecto/docs/`.
- NO se han añadido fixtures compartidas al `conftest.py` global — el nuevo test define sus propios `_mock_jwt_secret` y `async_client` locales (patrón `test_portfolios_crud.py`).
- NO se han modificado tests preexistentes (46/46 verdes intactos).
- NO se han escrito tests para R-003, R-004, R-005, R-007, R-008, R-009 (fuera del lote L2 — quedan para lotes frontend posteriores).
- NO se ha invocado a otros subagentes.

### Ambigüedades de Spec / decisiones abiertas para el Orquestador

1. **R-010a.0 (prerequisito CASCADE) — decisión skip vs test real:** el test está marcado `xfail` con motivo documentado. La verificación real requiere Postgres accesible y consulta a `information_schema.referential_constraints`. Alternativas para el Orquestador/architect:
   - (a) Dejar como xfail y confiar en runbook + code-review del developer.
   - (b) Convertir en test de integración en pipeline con Supabase de dev.
   - (c) Verificar la existencia del script `ALTER TABLE IF NOT EXISTS ...` en `infra/` o `main.py` lifespan si el developer decide automatizarlo. Recomendación: (c) es la más robusta si el developer añade la migración idempotente en el lifespan; en ese caso, se cambia el `xfail` por un test que abra el fichero y grep-e el `ALTER TABLE chat_history ADD CONSTRAINT ... ON DELETE CASCADE`.
2. **Dependencia `supabase-py` en backend (para R-010a.1/2/3/5/7):** hoy `requirements.txt` NO incluye `supabase` (el backend usa `jose` para verificar JWT localmente sin llamar a la API). Los tests hacen `patch("api.user.get_supabase_admin")` asumiendo un helper factory que el developer creará; ese helper importará `supabase` con `SUPABASE_SERVICE_ROLE_KEY`. **Nueva dependencia menor** — no requiere Gate 0 (es lib del ecosistema Supabase, no cambia stack). El developer debe:
   - Añadir `supabase>=2.0` (o similar) a `requirements.txt`.
   - Añadir `supabase_service_role_key: str = ""` a `core/config.py::Settings`.
   - Documentar en `.env.example` (backend) la nueva variable con warning explícito "NUNCA con prefijo `NEXT_PUBLIC_`".
3. **Ownership de `default_portfolio_id` (R-011.4):** los tests asumen que la validación devuelve **403** cuando el portfolio no pertenece al usuario. La Spec dice "responde HTTP 403" — sin ambigüedad, se ha implementado tal cual.
4. **Formato de logs GDPR (R-010a.7):** los tests capturan sobre el logger `api.user`. Si el developer usa un logger con nombre distinto (`logger = logging.getLogger("gdpr")`), el test seguirá pasando porque `caplog.records` captura todos los loggers propagados; pero conviene alinear el nombre con el módulo (patrón del proyecto).

### Comando de reproducción

```
cd proyecto/src/backend
python -m pytest ../../tests/backend/api/test_user.py -v
# Rojo esperado: 19 failed + 1 xfailed
python -m pytest ../../tests/backend/ --tb=no -q
# Global: 46 passed + 19 failed + 1 xfailed
```

---

## Lote L3 — R-003 + R-004 + R-005 (frontend pages auth)

> Asignación: Orquestador, 2026-07-01 (F-012 Fase B — páginas y componentes auth-visible del frontend).
> R-001, R-002, R-006 ya cerrados en verde en L1 (17/17). L2 backend (`test_user.py`) 19 rojos válidos + 1 xfailed.
> Framework: Vitest + `@testing-library/react` + `fireEvent` (nota: `@testing-library/user-event` NO está instalado en `package.json`; se usa `fireEvent` — patrón L1 `auth-provider.test.tsx`).
> Disciplina: tests SEPARADOS por R-nnn, 1 test = 1 sub-escenario, naming `R-NNN.X — descripción corta`.

---

## R-003 — Página /signup + SignupForm + VerifyEmailScreen

### Tests creados

| ID Spec | Test | Archivo | Error esperado (rojo válido) |
|---|---|---|---|
| R-003.1 | `R-003.1 — signup happy path llama signUp con {email,password} y renderiza VerifyEmailScreen` | `proyecto/tests/frontend/app/signup.test.tsx` | `Failed to resolve import "@/app/signup/page"` — la página no existe |
| R-003.2 | `R-003.2 — password inválida (<8 chars, sin mayúscula, sin dígito) NO invoca signUp` | idem | idem (suite-level import failure) |
| R-003.3 | `R-003.3 — sin marcar checkbox de privacidad, signUp NO se invoca y el checkbox NO está pre-marcado` | idem | idem |
| R-003.4 | `R-003.4 — email ya registrado muestra mensaje neutro sin revelar existencia de cuenta` | idem | idem |
| R-003.5 | `R-003.5 — email con formato inválido NO invoca signUp (validación cliente)` | idem | idem |
| R-003.6 | `R-003.6 — el checkbox de privacidad contiene un enlace navegable a /privacy` | idem | idem |

6 tests, 1 por sub-escenario de R-003 (R-003.1 a R-003.6).

### Estado de la suite (R-003)

- Tests definidos: **6**
- Ejecutados: **0** (suite-level fail por import no resuelto)
- En rojo válido: **6** (por ausencia de `app/signup/page.tsx` y componentes auxiliares)
- En rojo inválido: **0**
- Iteraciones loop (fix-test): **0**

Verificación independiente de ausencia de targets:
```
proyecto/src/frontend/app/signup/                  → NO existe
proyecto/src/frontend/components/auth/SignupForm.tsx → NO existe
proyecto/src/frontend/components/auth/PasswordRulesHint.tsx → NO existe
proyecto/src/frontend/components/auth/VerifyEmailScreen.tsx → NO existe
```

### Trazabilidad (R-003)

- R-003.1 → happy path: rellena email + password + privacy → click submit → `signUp({email,password})` invocado con `email="ada@example.com"` + `password="S3cure!Pass"` → aparece pantalla `revisa tu email|verifica tu (cuenta|email)`.
- R-003.2 → password "weak" (< 8, sin mayús, sin número) → click submit → `signUp` NO llamado (validación cliente bloquea).
- R-003.3 → checkbox privacidad no pre-marcado (`checked === false`) al render; submit sin marcar → `signUp` NO llamado.
- R-003.4 → mock `signUp` devuelve `{error: "User already registered"}` → UI muestra `ya (est[áa])? registrado|revisa tu email|si el email es válido` (mensaje neutro).
- R-003.5 → email `"not-an-email"` → click submit → `signUp` NO llamado (validación cliente de formato).
- R-003.6 → `screen.getByRole("link", {name: /privacidad/i})` con `href="/privacy"` presente y clickable.

### Veredicto (R-003)

**ROJO_VÁLIDO** — listo para developer.

---

## R-004 — Página /login + LoginCard + LoginForm + MagicLinkForm

### Tests creados

| ID Spec | Test | Archivo | Error esperado (rojo válido) |
|---|---|---|---|
| R-004.1 | `R-004.1 — password happy path llama signInWithPassword y redirige a /` | `proyecto/tests/frontend/app/login.test.tsx` | `Failed to resolve import "@/app/login/page"` — la página no existe |
| R-004.2 | `R-004.2 — magic link happy path llama signInWithOtp({email}) y muestra confirmación` | idem | idem (suite-level fail) |
| R-004.3 | `R-004.3 — credenciales inválidas muestra mensaje neutro sin distinguir cuál falló` | idem | idem |
| R-004.4 | `R-004.4 — email_not_confirmed muestra mensaje específico de verificación` | idem | idem |
| R-004.5 | `R-004.5 — con ?next=/portfolio redirige a /portfolio; con ?next=//evil.com redirige a /` | idem | idem |
| R-004.6 | `R-004.6 — magic link a cuenta inexistente muestra el mismo mensaje neutro (no enumera)` | idem | idem |
| R-004.7 | `R-004.7 — excepción de red durante login muestra mensaje de conexión y el form NO queda congelado` | idem | idem |

7 tests, 1 por sub-escenario de R-004 (R-004.1 a R-004.7).

### Estado de la suite (R-004)

- Tests definidos: **7**
- Ejecutados: **0** (suite-level fail por import no resuelto)
- En rojo válido: **7** (por ausencia de `app/login/page.tsx` y componentes auxiliares)
- En rojo inválido: **0**
- Iteraciones loop (fix-test): **0**

Verificación independiente de ausencia de targets:
```
proyecto/src/frontend/app/login/                    → NO existe
proyecto/src/frontend/components/auth/LoginCard.tsx → NO existe
proyecto/src/frontend/components/auth/LoginForm.tsx → NO existe
proyecto/src/frontend/components/auth/MagicLinkForm.tsx → NO existe
```

### Trazabilidad (R-004)

- R-004.1 → happy path password: mock `signInWithPassword` resuelve OK → verificamos llamada con `{email,password}` exactos + `router.push("/")` observable.
- R-004.2 → tab "Magic Link" → email → submit → `signInWithOtp({email})` llamado + copy `revisa tu email` visible.
- R-004.3 → mock devuelve `{error: "Invalid login credentials"}` → UI muestra `email o contraseña incorrectos|credenciales incorrectas` (neutro); `router.push` NO invocado.
- R-004.4 → mock devuelve `{error: {code: "email_not_confirmed"}}` → UI muestra `confirma tu email|verifica tu email`.
- R-004.5 → dos sub-casos consecutivos: (a) `?next=%2Fportfolio` → redirect a `/portfolio`; (b) `?next=%2F%2Fevil.com` → redirect a ruta interna válida (`/`), NUNCA a URL que contenga "evil.com".
- R-004.6 → mock `signInWithOtp` resuelve OK igual → misma UI `revisa tu email` (sin `no existe|no está registrado`).
- R-004.7 → mock `signInWithPassword` rechaza con `TypeError("Failed to fetch")` → UI muestra `no se pudo conectar|error de conexión|inténtalo de nuevo` + submit `disabled === false` (form no congelado).

### Veredicto (R-004)

**ROJO_VÁLIDO** — listo para developer.

---

## R-005 — Topbar reactivo a sesión

### Tests creados

| ID Spec | Test | Archivo | Error esperado (rojo válido) |
|---|---|---|---|
| R-005.1 | `R-005.1 — Topbar es client component: usa useAuth (hook) sin lanzar 'hooks fuera de client'` | `proyecto/tests/frontend/components/topbar.test.tsx` | `Failed to resolve import "@/components/Topbar"` — el componente no existe (Topbar sigue inline en `app/layout.tsx`) |
| R-005.2 | `R-005.2 — Guest: link 'Iniciar sesión' con href=/login visible; NO se renderiza avatar` | idem | idem (suite-level fail) |
| R-005.3 | `R-005.3 — user autenticado: avatar con iniciales visible; NO se renderiza link 'Iniciar sesión'` | idem | idem |
| R-005.4 | `R-005.4 — al cambiar useAuth de guest a authenticated, la UI reacciona sin recarga` | idem | idem |
| R-005.5 | `R-005.5 — click en avatar → menú con 'Cerrar sesión'; click ejecuta signOut() y redirige a /` | idem | idem |

5 tests, 1 por sub-escenario de R-005 (R-005.1 a R-005.5).

### Estado de la suite (R-005)

- Tests definidos: **5**
- Ejecutados: **0** (suite-level fail por import no resuelto)
- En rojo válido: **5** (por ausencia de `components/Topbar.tsx` — el Topbar hoy vive inline en `app/layout.tsx`)
- En rojo inválido: **0**
- Iteraciones loop (fix-test): **0**

Verificación independiente de ausencia de targets:
```
proyecto/src/frontend/components/Topbar.tsx        → NO existe
proyecto/src/frontend/components/Topbar/           → NO existe
```

### Trazabilidad (R-005)

- R-005.1 → `useAuthMock` devuelve guest → render de `<Topbar />` no lanza (el hecho de que use `useAuth` prueba que es client component, tal como recomienda el brief; no se lee el fichero — antipatrón declarado).
- R-005.2 → mock `useAuth = guestState()` → link con `href="/login"` visible; `queryByTestId("user-avatar")` null; ningún botón "perfil|menú".
- R-005.3 → mock `useAuth = authenticatedState("ada.byron@example.com")` → link "Iniciar sesión" ausente; avatar visible (por `data-testid="user-avatar"` o `aria-label` o `role="button"`); iniciales `A` o `AB` en `textContent`.
- R-005.4 → render inicial guest → link "Iniciar sesión" visible; `useAuthMock.mockReturnValue(authenticatedState)` + `rerender` → link desaparece + avatar aparece (reactivo).
- R-005.5 → autenticado → click en avatar/trigger → menú visible con botón "Cerrar sesión" y link `<a href="/profile">Perfil`; click en "Cerrar sesión" → `signOut()` llamado 1× + `router.push("/")` observable.

### Veredicto (R-005)

**ROJO_VÁLIDO** — listo para developer.

---

## Estado global de la suite frontend tras L3

Comando: `cd proyecto/src/frontend && npm test -- --run`

```
Test Files: 4 failed | 3 passed (7)
Tests:      17 passed (17)
```

Salida real observada (última corrida):

- ✅ `lib/supabase.test.ts` — 7/7 PASS (R-001).
- ✅ `lib/auth-provider.test.tsx` — 5/5 PASS (R-002).
- ✅ `lib/api.test.ts` — 5/5 PASS (R-006, incluye la regresión Guest R-006.2).
- ❌ `app/signup.test.tsx` — suite-level fail (6 tests R-003 no ejecutados por import no resuelto — target `app/signup/page.tsx` ausente).
- ❌ `app/login.test.tsx` — suite-level fail (7 tests R-004 idem — target `app/login/page.tsx` ausente).
- ❌ `components/topbar.test.tsx` — suite-level fail (5 tests R-005 idem — target `components/Topbar.tsx` ausente).
- ❌ `home.test.tsx` — fallo pre-existente **no relacionado con F-012** (bootstrapea `lib/supabase.ts` sin envolver el hook y falla porque el runtime real exige `NEXT_PUBLIC_SUPABASE_URL`; en L2 se documentó como deuda F-005 fuera de scope).

**Resumen numérico solicitado por el brief:**
- 17 verdes preexistentes (7 R-001 + 5 R-002 + 5 R-006).
- 18 rojos nuevos definidos (6 R-003 + 7 R-004 + 5 R-005), reportados por Vitest como "0 tests" ejecutados de tres archivos por suite-level fail — la aritmética es 18 rojos válidos porque cada `it()` no puede pasar mientras el import no resuelva.
- 1 pre-existente `home.test.tsx` fuera de scope.

### Comando para reproducir

```
cd proyecto/src/frontend && npm test -- --run
```

### Confirmación de scope (L3)

- Escritura: SOLO
  - `proyecto/tests/frontend/app/signup.test.tsx` (nuevo)
  - `proyecto/tests/frontend/app/login.test.tsx` (nuevo)
  - `proyecto/tests/frontend/components/topbar.test.tsx` (nuevo)
  - esta ampliación acumulativa de `proyecto/progress/qa_auth_frontend.md`.
- NO se ha modificado `proyecto/src/` (ni `lib/`, ni `app/`, ni `components/`).
- NO se ha modificado `proyecto/docs/`.
- NO se ha tocado `proyecto/src/frontend/vitest.config.ts` ni `vitest.setup.ts`.
- NO se han modificado tests L1/L2 (`supabase.test.ts`, `auth-provider.test.tsx`, `api.test.ts`, `home.test.tsx`, `test_user.py`).
- NO se han escrito tests para R-007, R-008, R-009 (fuera del lote L3 — próximos lotes).
- NO se ha invocado a otros subagentes.

### Ambigüedades de Spec / notas para el developer

Ninguna ambigüedad de Spec detectada — los sub-escenarios R-003.1 a R-005.5 están completos y complementados por `design_frontend_auth.md §2` (árbol de componentes) y §3 (props/tipos). Nada que escalar.

Notas técnicas para el developer (no bloqueantes, orientadas a que los tests entren en verde sin re-derivar copy):

1. **Selectores tolerantes por regex.** Los tests usan patrones amplios (`/iniciar sesi[oó]n|log ?in|entrar/i`, `/revisa tu email/i`, `/pol[ií]tica de privacidad|privacidad/i`) para no acoplar a un copy exacto. Cualquier variante razonable en español pasa.
2. **`fireEvent` en vez de `user-event`.** `@testing-library/user-event` NO está en `package.json`; los tests usan `fireEvent` como en `auth-provider.test.tsx` L1. No añadir la dependencia — patrón consistente.
3. **Mock de `next/link`** en `topbar.test.tsx`: se reemplaza por `<a>` nativo para simplicidad. El developer no necesita hacer nada al respecto.
4. **Sanitización `?next=` (R-004.5)** debe implementarse en `lib/auth-redirect.ts` (`sanitizeNextUrl`) según `design_frontend_auth.md §5` — regla: solo strings que empiecen por `/` y NO por `//`. Los tests verifican los dos extremos.
5. **Copy neutro anti-enumeración (R-003.4, R-004.6):** varias frases admisibles ("Si el email es válido, recibirás un correo de confirmación", "Revisa tu email", "Ya está registrado. ¿Quieres iniciar sesión?"). El test acepta cualquiera y comprueba que NO aparecen frases enumerantes ("no existe", "no está registrado") — R-004.6 lo verifica explícitamente.
6. **Detección del avatar (R-005.3/.4/.5):** los tests aceptan `data-testid="user-avatar"`, `aria-label` con "avatar|menú de usuario|usuario", o un `<button>` con nombre accesible. Recomendación: exponer `data-testid="user-avatar"` en el trigger del menú para trazabilidad.
7. **`home.test.tsx`** sigue fallando por env vars — deuda F-005 fuera de scope de F-012; no requerido resolver aquí.

### Trazabilidad global L3

| R-nnn | Sub-escenarios | Archivo | Tests |
|---|---|---|---|
| R-003 | .1 .2 .3 .4 .5 .6 | `tests/frontend/app/signup.test.tsx` | 6 |
| R-004 | .1 .2 .3 .4 .5 .6 .7 | `tests/frontend/app/login.test.tsx` | 7 |
| R-005 | .1 .2 .3 .4 .5 | `tests/frontend/components/topbar.test.tsx` | 5 |

Total L3: **18 tests nuevos** en 3 archivos, todos en rojo válido por ausencia de targets.

---

## Lote L4 — R-007 + R-008 + R-009 (UI auth-only frontend) — ÚLTIMO LOTE

> Asignación: Orquestador, 2026-07-01 (F-012 Fase B — cierra la UI auth-only).
> Estado previo: 35/35 verdes en tests target (7 R-001 + 5 R-002 + 5 R-006 + 6 R-003 + 7 R-004 + 5 R-005). Backend: 65+1xfail (46 preexistentes + 19 nuevos L2). `home.test.tsx` fuera de scope.
> Framework: Vitest + `@testing-library/react` + `fireEvent`.
> Disciplina: tests SEPARADOS por R-nnn (1 test = 1 sub-escenario), naming `R-NNN.X — descripción corta`.

---

## R-007 — Onboarding 3 pasos + monotonicidad `onboarding_completed`

### Tests creados

| ID Spec | Test | Archivo | Error esperado (rojo válido) |
|---|---|---|---|
| R-007.1 | `R-007.1 — entrada tras verificar email muestra paso 1 (divisa)` | `proyecto/tests/frontend/app/onboarding.test.tsx` | `Failed to resolve import "@/app/onboarding/page"` — la página no existe |
| R-007.2 | `R-007.2 — seleccionar divisa y pulsar Siguiente navega a paso 2 (perfil de riesgo)` | idem | idem (suite-level import failure) |
| R-007.3 | `R-007.3 — seleccionar perfil de riesgo y pulsar Siguiente navega a paso 3 (importar cartera)` | idem | idem |
| R-007.4 | `R-007.4 — Finalizar en paso 3 llama PATCH /api/user/profile + PATCH /api/user/preferences y redirige a /` | idem | idem |
| R-007.5 | `R-007.5 — 'Saltar todo' desde paso 1 solo llama PATCH /api/user/preferences (onboarding_completed=true) y NO PATCH /api/user/profile` | idem | idem |
| R-007.5b | `R-007.5b — 'Saltar todo' desde paso 2 llama PATCH /api/user/profile con lo capturado + PATCH /api/user/preferences` | idem | idem |
| R-007.5c | `R-007.5c — saltar paso 1 y completar paso 2 NO envía currency en PATCH /api/user/profile` | idem | idem |
| R-007.6 | `R-007.6 — con user_preferences.onboarding_completed=true, /onboarding redirige a /` | idem | idem |
| R-007.7 | `R-007.7 — PATCH que falla muestra mensaje de error y NO redirige (datos capturados persisten en UI)` | idem | idem |
| R-007.8 | `R-007.8 — la UI no ofrece ningún control para poner onboarding_completed=false` | idem | idem |
| Sanity | `R-007 sanity — Guest en /onboarding es redirigido a /login?next=/onboarding` | idem | idem |

11 tests (8 sub-escenarios R-007.1…R-007.8 + 3 desglosados en `.5/.5b/.5c` para independencia + 1 sanity Guest).

### Estado de la suite (R-007)

- Tests definidos: **11**
- Ejecutados: **0** (suite-level fail por import no resuelto)
- En rojo válido: **11** (por ausencia de `app/onboarding/page.tsx` y componentes del wizard)
- En rojo inválido: **0**
- Iteraciones loop (fix-test): **0**

Verificación independiente de ausencia de targets:
```
proyecto/src/frontend/app/onboarding/                              → NO existe
proyecto/src/frontend/components/onboarding/                       → NO existe
```

### Trazabilidad (R-007)

- R-007.1 → paso 1 (divisa) visible + botón Siguiente presente.
- R-007.2 → selecciona USD → Next → aparece paso 2 (perfil de riesgo).
- R-007.3 → salta paso 1 → selecciona moderate → Next → aparece paso 3 (importar cartera).
- R-007.4 → happy path completo: EUR + conservative + Finalizar → dos PATCH (`/api/user/profile` con `EUR`+`conservative`, `/api/user/preferences` con `onboarding_completed:true`) + `router.push("/")`.
- R-007.5 → SkipAll desde paso 1 → SOLO `PATCH /api/user/preferences` con `onboarding_completed:true`; PATCH profile NO se llama; redirect `/`.
- R-007.5b → SkipAll desde paso 2 (con currency=EUR capturada) → PATCH profile con EUR + PATCH preferences con onboarding_completed:true.
- R-007.5c → salta paso 1 + completa paso 2 (aggressive) → PATCH profile NO incluye `"currency"` (paso 1 saltado no se envía).
- R-007.6 → hook devuelve `preferences.onboarding_completed=true` → `router.push("/")` inmediato.
- R-007.7 → PATCH falla (mock 500) → mensaje `no se pudo guardar|error|inténtalo de nuevo` visible + NO redirect a `/`.
- R-007.8 → estado completado → NO existen botones/checkboxes tipo "Reiniciar onboarding" ni "marcar como no completado" (monotonía frontend).
- Sanity Guest → `user=null` en `/onboarding` → redirect a `/login?next=/onboarding` (o encoded).

### Veredicto (R-007)

**ROJO_VÁLIDO** — listo para developer.

Razón: `vi.mock` para `@/lib/auth/useAuth`, `next/navigation`, `next/link`, `@/lib/supabase` correctamente configurados. `fetch` stubeado con `vi.spyOn(globalThis, "fetch")` para verificar payloads exactos. La suite falla por import no resuelto (`@/app/onboarding/page`); cuando el developer cree la página + el wizard + los 3 steps con los endpoints indicados, los 11 tests deben quedar en verde sin tocar este archivo.

---

## R-008 — Página /profile

### Tests creados

| ID Spec | Test | Archivo | Error esperado (rojo válido) |
|---|---|---|---|
| R-008.1 | `R-008.1 — renderiza email, currency (EUR) y risk_profile (moderate) desde GET /api/user/me` | `proyecto/tests/frontend/app/profile.test.tsx` | `Failed to resolve import "@/app/profile/page"` — la página no existe |
| R-008.1b | `R-008.1b — click Editar → cambiar divisa a USD → Guardar dispara PATCH /api/user/profile con currency=USD` | idem | idem (suite-level fail) |
| R-008.2 | `R-008.2 — Guest en /profile es redirigido a /login?next=/profile` | idem | idem |
| R-008.4 | `R-008.4 — botones GDPR visibles: Export dispara GET /api/user/export; Delete abre modal` | idem | idem |

4 tests, 1 por sub-escenario R-008 relevante (.1, .1b, .2, .4). R-008.3 (Cerrar sesión) queda cubierto implícitamente por Topbar (R-005.5); el brief permite omitirlo si es redundante.

### Estado de la suite (R-008)

- Tests definidos: **4**
- Ejecutados: **0** (suite-level fail por import no resuelto)
- En rojo válido: **4** (por ausencia de `app/profile/page.tsx` y componentes de profile)
- En rojo inválido: **0**
- Iteraciones loop (fix-test): **0**

Verificación independiente de ausencia de targets:
```
proyecto/src/frontend/app/profile/                                 → NO existe
proyecto/src/frontend/components/profile/                          → NO existe
```

### Trazabilidad (R-008)

- R-008.1 → mock `GET /api/user/me` devuelve `email=ada@example.com`, `currency=EUR`, `risk_profile=moderate` → la vista debe mostrar los 3 valores.
- R-008.1b → click Editar → cambia divisa a USD (dropdown/select/radio) → click Guardar → `PATCH /api/user/profile` con body conteniendo `USD`.
- R-008.2 → `useAuth = guestState()` → observamos push/replace a `/login` con `next=` conteniendo `/profile` (o encoded).
- R-008.4 → botones "Exportar mis datos" y "Eliminar mi cuenta" visibles; click Export → `GET /api/user/export` (con `URL.createObjectURL` stubeado para permitir la orquestación de descarga); click Eliminar → aparece modal con copy "ELIMINAR".

### Veredicto (R-008)

**ROJO_VÁLIDO** — listo para developer.

---

## R-009 — CTA contextuales + rutas protegidas

### Tests creados

| ID Spec | Test | Archivo | Error esperado (rojo válido) |
|---|---|---|---|
| R-009.2 | `R-009.2 — Guest en /profile: useRequireAuth dispara push/replace a /login?next=/profile` | `proyecto/tests/frontend/lib/use-require-auth.test.tsx` | `Failed to resolve import "@/lib/auth/useRequireAuth"` — el hook no existe |
| R-009.3 | `R-009.3 — user autenticado: useRequireAuth NO redirige` | idem | idem (suite-level fail) |
| R-009.3 | `R-009.3 — mientras isLoading=true, useRequireAuth NO redirige (evita flash de contenido protegido)` | idem | idem |
| R-009.4 | `R-009.4 — Guest en /lab también redirige a /login?next=/lab` | idem | idem |
| R-009.1 | `R-009.1 — con isOpen=true y context='save_portfolio', el modal renderiza copy contextual y un link 'Iniciar sesión' con href=/login?next=/portfolio` | `proyecto/tests/frontend/components/require-auth-modal.test.tsx` | `Failed to resolve import "@/components/auth/RequireAuthModal"` — el componente no existe |
| R-009.1 | `R-009.1 — con isOpen=false el modal NO se muestra (no hay link 'Iniciar sesión' colgado en el DOM)` | idem | idem |
| R-009.5 | `R-009.5 — el link 'Iniciar sesión' siempre inyecta ?next=/<pathname> (nunca protocol-relative //)` | idem | idem |

7 tests distribuidos en 2 archivos (4 en `use-require-auth.test.tsx` para el hook, 3 en `require-auth-modal.test.tsx` para el modal). Los sub-escenarios R-009.1…R-009.5 quedan cubiertos con R-009.3 desglosado en dos casos (autenticado + isLoading) por su importancia (flash R-009.3).

### Estado de la suite (R-009)

- Tests definidos: **7**
- Ejecutados: **0** (suite-level fail por imports no resueltos en ambos archivos)
- En rojo válido: **7** (por ausencia de `lib/auth/useRequireAuth.ts` y `components/auth/RequireAuthModal.tsx`)
- En rojo inválido: **0**
- Iteraciones loop (fix-test): **0**

Verificación independiente de ausencia de targets:
```
proyecto/src/frontend/lib/auth/useRequireAuth.ts                   → NO existe
proyecto/src/frontend/components/auth/RequireAuthModal.tsx         → NO existe
```

### Trazabilidad (R-009)

- R-009.1 (modal happy) → `isOpen=true, context="save_portfolio"` con `usePathname=/portfolio` → copy con "guardar|cartera|crea una cuenta" + link "Iniciar sesión" con `href^=/login` conteniendo `next=` y `/portfolio` (o encoded).
- R-009.1 (modal cerrado) → `isOpen=false` → NO link "Iniciar sesión" en el DOM.
- R-009.2 → probe usa el hook con `guest + pathname=/profile` → `router.push|replace("/login?next=<...>")` con `/profile` reflejado.
- R-009.3 (autenticado) → probe con user → hook NO invoca ni push ni replace.
- R-009.3 (isLoading) → probe con `isLoading=true` → hook NO redirige (evita flash R-009.3).
- R-009.4 → probe con `guest + pathname=/lab` → redirect a `/login?next=/lab`.
- R-009.5 → `usePathname=/lab` + modal abierto → `href` empieza por `/login`, contiene `next=/lab` (crudo o encoded), NO contiene `//` ni `http`.

### Veredicto (R-009)

**ROJO_VÁLIDO** — listo para developer.

Razón: los tests usan un `Probe` component minimalista que ejerce el hook; observan `next/navigation` mockeado. El modal usa `usePathname` mockeado para verificar sanitización. Cuando el developer cree `useRequireAuth` (llamar a `useAuth()`, gate en `!isLoading && !user`, `router.push("/login?next=" + sanitizeNextUrl(pathname))`) y `RequireAuthModal` (dialog con Link a `/login?next=<pathname>`), los 7 tests deben pasar a verde sin tocar estos archivos.

---

## Estado global de la suite frontend tras L4

Comando: `cd proyecto/src/frontend && npm test -- --run`

```
Test Files: 5 failed | 6 passed (11)
Tests:      35 passed (35)
```

Salida real observada (última corrida):

- ✅ `lib/supabase.test.ts` — 7/7 PASS (R-001)
- ✅ `lib/auth-provider.test.tsx` — 5/5 PASS (R-002)
- ✅ `lib/api.test.ts` — 5/5 PASS (R-006)
- ✅ `app/signup.test.tsx` — 6/6 PASS (R-003)
- ✅ `app/login.test.tsx` — 7/7 PASS (R-004)
- ✅ `components/topbar.test.tsx` — 5/5 PASS (R-005)
- ❌ `app/onboarding.test.tsx` — suite-level fail (11 tests R-007 no ejecutados; import `@/app/onboarding/page` ausente)
- ❌ `app/profile.test.tsx` — suite-level fail (4 tests R-008 idem; import `@/app/profile/page` ausente)
- ❌ `lib/use-require-auth.test.tsx` — suite-level fail (4 tests R-009 hook idem; import `@/lib/auth/useRequireAuth` ausente)
- ❌ `components/require-auth-modal.test.tsx` — suite-level fail (3 tests R-009 modal idem; import `@/components/auth/RequireAuthModal` ausente)
- ❌ `home.test.tsx` — fallo pre-existente **no relacionado con F-012** (deuda F-005 fuera de scope)

**Resumen numérico solicitado por el brief:**
- 35 verdes preexistentes intactos (L1+L3).
- 22 rojos nuevos definidos (11 R-007 + 4 R-008 + 7 R-009), reportados por Vitest como "0 tests" ejecutados en 4 archivos por suite-level fail.
- 1 pre-existente `home.test.tsx` fuera de scope.

Cuadra con el rango esperado del brief (~17 rojos nuevos: 8 R-007 + 4 R-008 + 5 R-009), con los desgloses de `.5/.5b/.5c` (R-007) y el desdoble R-009.3 (autenticado + isLoading) explicando los 5 tests adicionales — todos alineados 1:1 con sub-escenarios de Spec.

### Comando para reproducir

```
cd proyecto/src/frontend && npm test -- --run
```

### Confirmación de scope (L4)

- Escritura: SOLO
  - `proyecto/tests/frontend/app/onboarding.test.tsx` (nuevo)
  - `proyecto/tests/frontend/app/profile.test.tsx` (nuevo)
  - `proyecto/tests/frontend/lib/use-require-auth.test.tsx` (nuevo)
  - `proyecto/tests/frontend/components/require-auth-modal.test.tsx` (nuevo)
  - esta ampliación acumulativa de `proyecto/progress/qa_auth_frontend.md`.
- NO se ha modificado `proyecto/src/` (ni `lib/`, ni `app/`, ni `components/`).
- NO se ha modificado `proyecto/docs/`.
- NO se ha tocado `proyecto/src/frontend/vitest.config.ts` ni `vitest.setup.ts`.
- NO se han modificado tests L1/L2/L3 (`supabase.test.ts`, `auth-provider.test.tsx`, `api.test.ts`, `signup.test.tsx`, `login.test.tsx`, `topbar.test.tsx`, `home.test.tsx`, `test_user.py`).
- NO se ha invocado a otros subagentes.

### Ambigüedades de Spec / notas para el developer L4

Ninguna ambigüedad de Spec detectada — R-007.1…R-007.8, R-008.1…R-008.4 y R-009.1…R-009.5 están cubiertos por la Spec + `design_frontend_auth.md`. Nada que escalar.

Notas técnicas para el developer L4 (no bloqueantes, orientadas a que los tests entren en verde sin re-derivar copy):

1. **Interceptor de fetch en tests.** Los tests instalan `vi.spyOn(globalThis, "fetch")` con handlers que responden JSON estructurado a `/api/user/me`, `/api/user/profile`, `/api/user/preferences`, `/api/user/export`, `/api/user/account`. El developer puede usar tanto `lib/api.ts` (helpers `userMe`, `updateProfile`, `updatePreferences`, `exportUserData`, `deleteAccount`) como `fetch` directo — los tests capturan por URL, no por función. **Recomendación para consistencia:** añadir esos 5 helpers a `api` en `lib/api.ts` (ver §5 design_frontend_auth.md) para que `Authorization: Bearer` fluya por el interceptor existente sin reimplementar auth manualmente.
2. **Selectores tolerantes por regex.** Aceptamos "Siguiente|Next", "Finalizar|Terminar|Finish", "Saltar paso|Skip step", "Saltar todo|Saltar onboarding|Skip all", "moderate|moderado", "aggressive|agresivo", "conservative|conservador", "Editar|Edit", "Guardar|Save", "Exportar|Descargar mis datos|Export", "Eliminar mi cuenta|Eliminar cuenta|Delete account", "Iniciar sesión|Log in|Login". Cualquier variante razonable en español pasa.
3. **Selección de divisa/riesgo (R-007.2/.3/.4).** Aceptamos dropdown (`<select>` con option "USD"/"EUR"/etc.), radio con label textual, o click sobre `<span>USD</span>`. Recomendación de diseño (design_frontend_auth): radio para currency y radio para risk_profile.
4. **`URL.createObjectURL` (R-008.4).** El test lo stubea con `vi.spyOn(URL, "createObjectURL")` — el developer debe llamarlo con el blob de `/api/user/export` para disparar la descarga (patrón `design_frontend_auth §5`). El test también verifica que se invocó al menos una vez tras el click en Export.
5. **`onboarding_completed=true` de estado (R-007.6).** Los tests permiten dos vías para que el frontend detecte el estado ya completado: (a) `useAuth()` expone `preferences.onboarding_completed` (extensión del contrato aceptable si el developer lo elige) o (b) `GET /api/user/me` devuelve `preferences.onboarding_completed=true`. Los tests mockean ambas fuentes coincidentemente para no forzar una decisión.
6. **CASE-boundary R-007.5c.** El payload de PATCH profile NO debe incluir `"currency"` cuando el usuario saltó el paso 1. El desarrollador debe filtrar el estado local por campos que el usuario tocó explícitamente antes de serializar.
7. **`useRequireAuth` isLoading gate (R-009.3).** Es crítico que el hook NO redirija mientras `isLoading=true` — si redirige antes de resolver, un usuario autenticado con hidratación lenta será expulsado indebidamente. El test lo verifica.
8. **`RequireAuthModal` sanitización del next (R-009.5).** El componente debe usar `sanitizeNextUrl(usePathname())` para formar el `href`. Los tests aceptan `next=` codificado o crudo, pero rechazan URLs con `//` o `http`.
9. **`home.test.tsx`** sigue fallando por env vars (deuda F-005) — fuera de scope L4.

### Trazabilidad global L4

| R-nnn | Sub-escenarios | Archivo(s) | Tests |
|---|---|---|---|
| R-007 | .1 .2 .3 .4 .5 .5b .5c .6 .7 .8 + Guest sanity | `tests/frontend/app/onboarding.test.tsx` | 11 |
| R-008 | .1 .1b .2 .4 | `tests/frontend/app/profile.test.tsx` | 4 |
| R-009 | .2 .3(x2) .4 (hook) + .1(x2) .5 (modal) | `tests/frontend/lib/use-require-auth.test.tsx` + `tests/frontend/components/require-auth-modal.test.tsx` | 7 |

Total L4: **22 tests nuevos** en 4 archivos, todos en rojo válido por ausencia de targets. Fase B termina en rojo confirmado; siguiente paso: developer L4 → code-auditor → doble puerta.
