-- Migración F-015 profile-personal-data (R-001)
-- Fecha: 2026-07-04
-- Aplicación: Supabase MCP apply_migration (nombre: add_personal_data_to_user_profiles)
-- Reversión: ALTER TABLE public.user_profiles
--              DROP CONSTRAINT user_profiles_birth_date_range,
--              DROP COLUMN first_name, DROP COLUMN last_name, DROP COLUMN birth_date;
--
-- Columnas nullable sin default: ALTER O(1), sin rewrite ni backfill.
-- CHECK de rango como defensa en profundidad (la validación primaria es Pydantic).

ALTER TABLE public.user_profiles
  ADD COLUMN first_name  varchar(80),
  ADD COLUMN last_name   varchar(120),
  ADD COLUMN birth_date  date,
  ADD CONSTRAINT user_profiles_birth_date_range CHECK (
    birth_date IS NULL
    OR (birth_date >= DATE '1900-01-01' AND birth_date <= CURRENT_DATE)
  );
