# Spec: Datos personales en Mi perfil (nombre, apellidos, fecha de nacimiento)

> Feature: `profile-personal-data` · `features.json` id F-015
> Plantilla: `.harness/templates/proyecto/spec-bdd.md.template`
> Estado: borrador → GATE 1
> Origen: Incidencias.md #2 (2026-07-04)

## Contexto

La página "Mi perfil" solo permite editar divisa y perfil de riesgo. El usuario quiere poder registrar su nombre, apellidos y fecha de nacimiento. Son datos opcionales (el registro sigue siendo solo email+contraseña) que se muestran y editan en `/profile`, viajan por la API existente de perfil y quedan cubiertos por los flujos GDPR ya implementados (export y borrado).

## Requerimientos

- **R-001:** La tabla `user_profiles` admite `first_name` (≤80), `last_name` (≤120) y `birth_date` (date), opcionales, con CHECK de rango de fecha en BD.
- **R-002:** `GET /user/me` devuelve los tres campos nuevos (null si no están informados).
- **R-003:** `PATCH /user/profile` acepta y persiste los tres campos, con normalización (trim) y límites de longitud.
- **R-004:** `birth_date` inválida (futura, anterior a 1900, o formato no ISO) se rechaza con 422 sin persistir nada.
- **R-005:** El export GDPR (`GET /user/export`) incluye los campos nuevos correctamente serializados.
- **R-006:** La vista "Mi perfil" muestra los tres campos y permite editarlos junto a divisa y riesgo.

## Escenario: R-001 — Esquema ampliado

**Dado** la base de datos con la tabla `user_profiles` existente
**Cuando** se aplica la migración `add_personal_data_to_user_profiles`
**Entonces** existen las columnas `first_name varchar(80)`, `last_name varchar(120)` y `birth_date date`, las tres nullable, con constraint CHECK `birth_date >= 1900-01-01 AND birth_date <= CURRENT_DATE`, y el modelo SQLAlchemy `UserProfile` las expone; los perfiles existentes conservan sus datos con los campos nuevos a NULL.

## Escenario: R-002 — GET /user/me expone los campos

**Dado** un usuario autenticado cuyo perfil no tiene datos personales informados
**Cuando** llama a `GET /user/me`
**Entonces** la respuesta incluye `profile.first_name = null`, `profile.last_name = null` y `profile.birth_date = null` (además de los campos actuales), y si el perfil sí los tiene informados se devuelven sus valores, con `birth_date` en formato ISO `YYYY-MM-DD`.

## Escenario: R-003 — PATCH persiste con normalización

**Dado** un usuario autenticado
**Cuando** envía `PATCH /user/profile` con `{"first_name": "  Miguel ", "last_name": "Fernández García", "birth_date": "1985-03-14"}`
**Entonces** responde 200 con los valores persistidos y normalizados (`first_name = "Miguel"`, trim aplicado), la actualización es parcial (los campos no enviados no cambian), enviar `""` o solo espacios en un campo de texto lo guarda como NULL (borrado del dato), y un valor que exceda la longitud máxima (81/121 caracteres) responde 422 sin persistir.

## Escenario: R-004 — birth_date inválida → 422

**Dado** un usuario autenticado
**Cuando** envía `PATCH /user/profile` con `birth_date` futura (p. ej. mañana), anterior a `1900-01-01`, o mal formada (`"14/03/1985"`, `"ayer"`)
**Entonces** responde 422 con detalle del error, no persiste ningún campo de esa petición, y enviar `birth_date: null` explícito borra el dato (200).

## Escenario: R-005 — Export GDPR incluye los campos

**Dado** un usuario autenticado con nombre, apellidos y fecha de nacimiento informados
**Cuando** llama a `GET /user/export`
**Entonces** el JSON descargado incluye `profile.first_name`, `profile.last_name` y `profile.birth_date` (ISO `YYYY-MM-DD`), y la serialización no falla por el tipo `date` de Postgres (rama `date` en `jsonable()`).

## Escenario: R-006 — UI de Mi perfil

**Dado** un usuario autenticado en `/profile`
**Cuando** la vista carga
**Entonces** se muestran las filas "Nombre", "Apellidos" y "Fecha de nacimiento" (con "—" si están vacías); al pulsar "Editar" aparecen inputs de texto para nombre/apellidos y un input `type="date"` para la fecha; "Guardar" envía solo los campos del perfil vía `PATCH /user/profile` y refresca la vista; un error del backend (422) se muestra sin perder los valores tecleados.

## Notas de diseño

- **Contrato API:** se amplían `UserProfileOut` y `UserProfileUpdate`; `USER_PROFILE_UPDATE_FIELDS` y la lista `RETURNING` de `patch_profile` en `api/user.py` incorporan los tres campos. `GET /me` y `GET /export` usan `SELECT *` y no requieren cambios de query.
- **Validación primaria en Pydantic** (`UserProfileUpdate`): trim, `""` → None, longitudes 80/120, `birth_date` tipo `datetime.date` con rango [1900-01-01, hoy]. El CHECK en BD es defensa en profundidad.
- **Serialización:** `jsonable()` en `api/user.py` gana rama `isinstance(obj, date)` (antes del check `datetime`, que es subclase — orden: `datetime` primero, luego `date`).
- **Frontend:** `ProfileView.tsx` extiende el modo edición existente; tipo `UserMeResponse` en `lib/api.ts` gana los tres campos opcionales.

## Diseño BD

Integrado desde `progress/db_profile-personal-data.md` (database-reviewer, PASS): columnas nullable sin default (ALTER O(1), sin backfill), `date` sin TZ, CHECK de rango, sin índices nuevos, RLS existente cubre las columnas (por fila), migración vía MCP Supabase `apply_migration`, reversible con DROP COLUMN.

## Casos límite considerados

- Perfil existente sin fila en `user_profiles` (el lazy upsert de `GET /me` la crea; PATCH sobre fila inexistente ya está cubierto por el flujo actual).
- Strings con solo espacios → NULL (no guardar cadenas vacías).
- Nombres con caracteres no ASCII (tildes, ñ, guiones) → válidos; no se filtra por "solo letras".
- `birth_date` = hoy → válida (límite superior inclusive).
- Payload con campos desconocidos → ignorados (`extra="ignore"` ya vigente).
- Export con `birth_date` NULL → `null` en JSON, sin error de serialización.

## Fuera de alcance

- Obligatoriedad de los datos o verificación de mayoría de edad (decisión de producto no solicitada).
- Recogida de estos datos en el signup u onboarding.
- Separación de apellidos en dos campos.
- i18n de los literales nuevos (F-018).

## Implicaciones de seguridad (Tanda B)

| R-nnn | Superficie | Comportamiento / restricción esperada |
|---|---|---|
| R-002/R-003 | auth + PII | Solo el propio usuario autenticado (JWT) lee/escribe sus datos; sin endpoint que exponga datos de terceros. |
| R-003/R-004 | input | Validación estricta en Pydantic (longitud, tipo, rango); SQL siempre parametrizado (patrón existente `_execute_update`). |
| R-005 | datos | PII incluida en export (derecho de portabilidad); el borrado de cuenta ya elimina la fila (cascade desde auth.users). |
| Global | logs | No loguear nombre/apellidos/fecha en logs del backend (patrón existente: solo `user_hash`). |
