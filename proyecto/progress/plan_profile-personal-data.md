# Plan de tests — feature profile-personal-data (GATE 1.5)

> Agente: qa-engineer · Fecha: 2026-07-04
> Plantilla: `.harness/templates/proyecto/plan-test-mapping.md.template`
> **No escribe tests** — solo mapeo Spec ↔ tests. Espera aprobación humana.

## Spec de referencia

- Ruta: `docs/specs/profile-personal-data.md`
- Escenarios: 6 (R-001 … R-006)

## Mapeo R-nnn → test

| R-nnn | Nombre test propuesto | Archivo destino | Asserts (por «Entonces») | Fallo rojo esperado |
|---|---|---|---|---|
| R-001 | `test_R_001_1_modelo_expone_columnas_personales` | `tests/backend/api/test_profile_personal_data.py` | `UserProfile.__table__.columns` contiene `first_name` (String(80), nullable), `last_name` (String(120), nullable), `birth_date` (Date, nullable) | `AssertionError` (columnas ausentes) |
| R-001 | `test_R_001_2_migracion_sql_existe_y_es_correcta` | ídem | existe `proyecto/infra/migrations/add_personal_data_to_user_profiles.sql`; contiene los 3 `ADD COLUMN` y el CHECK de rango | `FileNotFoundError` |
| R-002 | `test_R_002_1_get_me_devuelve_campos_null_por_defecto` | ídem | 200; `profile.first_name/last_name/birth_date == None` (fila mock sin los campos → schema los completa a null) | `KeyError`/campos ausentes en respuesta |
| R-002 | `test_R_002_2_get_me_devuelve_valores_informados` | ídem | 200; fila mock con valores → respuesta los refleja; `birth_date == "1985-03-14"` (ISO) | campos ausentes en `UserProfileOut` |
| R-003 | `test_R_003_1_patch_persiste_y_normaliza_trim` | ídem | 200; el SQL generado incluye los 3 campos (inspección de params del mock); `first_name` llega a BD sin espacios ("  Miguel " → "Miguel") | 200 pero campos ignorados (whitelist) → asserts de params fallan |
| R-003 | `test_R_003_2_patch_string_vacio_guarda_null` | ídem | `first_name: "   "` → param NULL; 200 | param llega como "   " |
| R-003 | `test_R_003_3_patch_longitud_excesiva_422` | ídem | `first_name` de 81 chars y `last_name` de 121 → 422; `db.execute` NO llamado | 200 (sin validación) |
| R-004 | `test_R_004_1_birth_date_futura_422` | ídem | fecha mañana → 422; sin llamada a BD | 200/500 |
| R-004 | `test_R_004_2_birth_date_anterior_1900_422` | ídem | `1899-12-31` → 422 | 200/500 |
| R-004 | `test_R_004_3_birth_date_malformada_422` | ídem | `"14/03/1985"` → 422 (Pydantic date parse) | 200/500 |
| R-004 | `test_R_004_4_birth_date_null_borra_dato` | ídem | `birth_date: null` explícito → 200, param NULL en UPDATE | null ignorado por `exclude_unset` mal aplicado |
| R-005 | `test_R_005_1_export_incluye_campos_e_iso_date` | ídem | export con fila mock que incluye `datetime.date(1985,3,14)` → 200; JSON `profile.birth_date == "1985-03-14"`; sin `TypeError` de serialización | `TypeError: Object of type date is not JSON serializable` |
| R-006 | `R-006.1 — ProfileView muestra Nombre/Apellidos/Fecha con "—" si vacíos` | `tests/frontend/components/profile-personal-data.test.tsx` | render con mock `api.userMe` → filas visibles; "—" para null | `getByText` falla (filas ausentes) |
| R-006 | `R-006.2 — modo edición muestra inputs y date picker` | ídem | click Editar → inputs text (nombre/apellidos) + `input[type=date]` | inputs ausentes |
| R-006 | `R-006.3 — Guardar envía PATCH con los campos y refresca` | ídem | mock `api.updateProfile` llamado con `{first_name, last_name, birth_date}`; vista refrescada | `updateProfile` sin los campos nuevos |
| R-006 | `R-006.4 — error 422 del backend se muestra sin perder valores` | ídem | mock rechaza → mensaje de error visible; inputs conservan lo tecleado | error silencioso / inputs reseteados |

## Fixtures / helpers necesarios

- Backend: reutilizar patrón de `tests/backend/api/test_user.py` (`_token`/`_auth_headers` HS256 + `AsyncMock` de sesión vía `dependency_overrides`). Helper nuevo: captura de `params` pasados a `db.execute` para asertar la normalización.
- Frontend: mock de `@/lib/api` (`userMe`, `updateProfile`) + `@/lib/auth/useAuth`, patrón de `tests/frontend/` existente.

## Escenarios ambiguos

- Ninguno. (Nota: R-001.2 fija que la migración SQL se versiona en `proyecto/infra/migrations/` además de aplicarse vía MCP Supabase — nuevo directorio, coherente con la revisión del database-reviewer.)

## Batching propuesto (precedente F-012/F-014)

- **L1:** R-001 + R-002 (esquema + lectura) → rojo → verde
- **L2:** R-003 + R-004 (escritura + validación) → rojo → verde
- **L3:** R-005 (export) → rojo → verde
- **L4:** R-006 (frontend) → rojo → verde

## Veredicto qa-engineer

**LISTO_PARA_GATE_1_5** — pendiente aprobación humana.
