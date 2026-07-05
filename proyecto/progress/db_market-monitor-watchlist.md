# Diseño BD — F-021 market-monitor-watchlist

> Agente: database-reviewer (paso 3.7 DB-HEAVY) · Fecha: 2026-07-05
> Veredicto: **PASS diseño** — tabla nueva aislada, FK estándar, constraints de negocio.

## Cambio propuesto

Una tabla nueva `public.user_watchlist`:

```sql
CREATE TABLE public.user_watchlist (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ticker     varchar(20) NOT NULL,
  added_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, ticker)
);

-- RLS coherente con las demás tablas de usuario
ALTER TABLE public.user_watchlist ENABLE ROW LEVEL SECURITY;

-- Política: cada usuario solo ve/modifica sus propias filas
CREATE POLICY user_watchlist_owner ON public.user_watchlist
  FOR ALL USING (user_id = auth.uid());

-- Índice implícito por UNIQUE (user_id, ticker) — cubre los queries por usuario
-- No se necesita índice adicional
```

### Decisiones de diseño

- **`varchar(20)`** para ticker: los tickers de Finnhub/Yahoo van de 1 a ~12 caracteres (ej. `BRK.A`, `QBTC.U.TO`); 20 da margen.
- **`UNIQUE (user_id, ticker)`**: impide duplicados a nivel BD. El índice compuesto que crea Postgres cubre `WHERE user_id = :uid` (la query principal).
- **Sin columna `display_name`**: el nombre legible se obtiene del batch de quotes/profile al cargar el dashboard — no duplicar datos volátiles en la tabla.
- **Límite de 3 favoritos**: se aplica en la capa de aplicación (CHECK de conteo en el endpoint POST), no como constraint BD, por la misma razón que F-019: el límite es configuración operativa, no esquema.
- **`ON DELETE CASCADE`**: al borrar la cuenta (GDPR), los favoritos se eliminan automáticamente.
- **RLS + política**: coherente con `user_profiles`, `user_preferences`, `portfolios`. El backend conecta con rol `postgres` (owner, BYPASSRLS=true), pero la política protege contra acceso directo vía anon key.

## Impacto

- **Tabla nueva, cero impacto en esquema existente.** No modifica ninguna tabla ni columna actual.
- **`GET /user/export` (GDPR)**: debe incluir la watchlist en el JSON de portabilidad. Cambio aditivo en `api/user.py`.
- **Borrado GDPR**: cubierto por `ON DELETE CASCADE` en la FK a `auth.users(id)`.
- **Advisor Supabase**: la tabla tendrá RLS habilitado con política → sin WARNING nuevo. INFO `rls_enabled_no_policy` no aplica porque sí hay política.

## Migración y reversión

- **Aplicación:** MCP Supabase `apply_migration`, nombre `create_user_watchlist`.
- **Reversión:** `DROP TABLE IF EXISTS public.user_watchlist;`
- **Verificación post:** `information_schema.tables` + `information_schema.columns` + advisor sin hallazgos nuevos.

## Alternativas descartadas

1. **JSONB `watchlist_tickers` en `user_preferences`**: simple pero impide queries relacionales, complica el UNIQUE/límite, y no permite `ON DELETE CASCADE` individual (borrar un ticker sin reescribir el array).
2. **Tabla con `display_name` y `last_price`**: duplica datos que caducan cada 30s — el precio se obtiene en la carga del dashboard via `batchAssets`.
3. **CHECK constraint para límite de 3**: Postgres no soporta CHECK que referencie conteos de otras filas; un trigger sería posible pero sobredimensionado para un límite configurable.
