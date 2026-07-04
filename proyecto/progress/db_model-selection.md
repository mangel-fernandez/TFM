# Diseño BD — F-019 chat-model-selection

> Agente: database-reviewer (paso 3.7 DB-HEAVY) · Fecha: 2026-07-04
> Veredicto: **PASS diseño** — cambio aditivo mínimo sobre tabla existente.

## Cambio propuesto

Una única columna nueva en `public.user_preferences`:

```sql
ALTER TABLE public.user_preferences
  ADD COLUMN llm_model varchar(120);
```

- **Nullable, sin default:** `NULL` = "usar el modelo por defecto del servidor" (`LLM_MODEL`). No se materializa el default en BD a propósito: si mañana cambia el default del servidor, los usuarios sin preferencia explícita lo heredan automáticamente.
- **`varchar(120)`:** los IDs NIM (`org/nombre-variante`) rondan 20–45 caracteres; 120 da margen sin permitir payloads absurdos. Límite como defensa en profundidad — la validación primaria es la whitelist en Pydantic.
- **Sin CHECK de valores en BD:** la whitelist vive en `LLM_ALLOWED_MODELS` (env var) y cambia sin migración; un CHECK la fosilizaría en el esquema y cada alta/baja de modelo exigiría `ALTER TABLE`. Decisión consciente: BD garantiza forma (longitud/tipo), la app garantiza pertenencia a la lista.
- **Sin índice:** la columna solo se lee por PK (`WHERE user_id = :uid`), nunca se filtra por ella.

## Impacto

- **ALTER O(1):** columna nullable sin default → sin rewrite de tabla ni backfill. Tabla pequeña (1 fila/usuario).
- **Filas existentes:** quedan a NULL → comportamiento idéntico al actual (default del servidor). Cero impacto retroactivo.
- **RLS:** `user_preferences` ya tiene su política por fila; la columna nueva queda cubierta automáticamente.
- **`SELECT *` existentes:** `GET /user/me` y `GET /user/export` ya vuelcan la fila completa de `user_preferences` → exponen la columna sin cambio de query (sí de schema Pydantic: `UserPreferencesOut`).
- **Borrado GDPR:** `user_preferences.user_id` → `auth.users(id) ON DELETE CASCADE` ya vigente; la preferencia se borra con la cuenta.

## Migración y reversión

- **Aplicación:** MCP Supabase `apply_migration`, nombre `add_llm_model_to_user_preferences` (patrón F-015), ANTES del deploy del backend. Aditiva: no rompe el backend actual.
- **Reversión:** `ALTER TABLE public.user_preferences DROP COLUMN llm_model;`
- **Verificación post:** `information_schema.columns` (tipo/longitud/nullable) + advisor de Supabase sin hallazgos nuevos.

## Alternativas descartadas

1. **Tabla `llm_models` como catálogo en BD** — sobredimensionado: el catálogo es configuración operativa (cambia con el proveedor, no con los datos); env var + constante con metadatos en el backend es más simple y no requiere migraciones por cada modelo.
2. **JSONB `settings` genérico en `user_preferences`** — flexible pero pierde tipado, complica la whitelist de columnas del PATCH (`USER_PREFERENCES_UPDATE_FIELDS`) y no hay más preferencias previstas que lo justifiquen.
3. **CHECK con la lista de modelos** — ver arriba (fosiliza la whitelist en el esquema).
