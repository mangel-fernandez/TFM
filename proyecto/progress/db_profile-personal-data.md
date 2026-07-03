# Informe database-reviewer — F-015 profile-personal-data (pase de diseño, paso 3.7)

> Agente: database-reviewer · Fase A (diseño de esquema)
> Feature: F-015 `profile-personal-data`
> Fecha: 2026-07-04

## Alcance

Ampliar `user_profiles` con datos personales opcionales: nombre, apellidos y fecha de nacimiento (Incidencias.md #2).

## Esquema recomendado

```sql
ALTER TABLE public.user_profiles
  ADD COLUMN first_name  varchar(80),
  ADD COLUMN last_name   varchar(120),
  ADD COLUMN birth_date  date,
  ADD CONSTRAINT user_profiles_birth_date_range CHECK (
    birth_date IS NULL
    OR (birth_date >= DATE '1900-01-01' AND birth_date <= CURRENT_DATE)
  );
```

### Decisiones

| Decisión | Justificación |
|---|---|
| Columnas **nullable, sin default** | Campos opcionales; los perfiles existentes no requieren backfill. `ALTER TABLE ... ADD COLUMN` nullable es O(1) en Postgres (sin rewrite de tabla). |
| `varchar(80)` / `varchar(120)` | Coherente con `display_name varchar(120)` existente. Límite duro en BD como defensa en profundidad; la validación primaria vive en Pydantic. |
| `date` (no `timestamptz`) | Una fecha de nacimiento no tiene componente horario ni zona. Evita bugs de off-by-one por TZ. |
| CHECK de rango en BD | Defensa en profundidad ante escrituras que no pasen por la API (SQL editor, scripts). `CURRENT_DATE` en CHECK es válido en Postgres (se evalúa al escribir). |
| **Sin índices nuevos** | Nunca se filtra ni ordena por estos campos; solo lectura por PK `id`. |
| **Dos apellidos en un campo** | `last_name` almacena "apellidos" completos (patrón español); separar en `last_name_1/2` no aporta a ningún caso de uso actual. |

### RLS

`user_profiles` ya tiene RLS habilitado con políticas por fila (`id = auth.uid()`); las columnas nuevas quedan cubiertas automáticamente (RLS es por fila, no por columna). El backend accede vía Session Pooler con rol `postgres` (bypass RLS) — sin cambios.

### Estrategia de migración

El proyecto no usa Alembic; el esquema se gestiona con migraciones SQL aplicadas vía MCP de Supabase (`apply_migration`, nombre sugerido: `add_personal_data_to_user_profiles`). Reversible con `ALTER TABLE ... DROP COLUMN` (documentar en la migración).

### Impacto en el código existente

- `models/user_profile.py`: añadir las 3 `Column`.
- `schemas/user.py`: `UserProfileOut` (+3 campos), `UserProfileUpdate` (+3 campos con validadores trim/longitud/rango de fecha).
- `api/user.py`: ampliar `USER_PROFILE_UPDATE_FIELDS` y la lista `RETURNING` del PATCH. `GET /me` y `GET /export` usan `SELECT *` → recogen las columnas sin cambios, **pero** `jsonable()` no serializa `datetime.date` (solo `datetime`) → añadir rama `date` o el export romperá con birth_date poblado.
- GDPR: export incluye los campos automáticamente; delete (borrado de cuenta Supabase, cascade) los cubre.

## Veredicto

**PASS (diseño)** — esquema trivial y seguro; sin riesgos de rendimiento ni de migración. Pase de optimización (paso 11.5) previsiblemente N/A salvo cambios durante Fase B.
