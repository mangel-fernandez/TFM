# DB — Habilitar RLS en tablas públicas/caché (market_data_cache, price_history, news_embeddings)

- **Fecha:** 2026-07-04
- **Origen:** Advisor de seguridad de Supabase (proyecto `<supabase-project-ref>`): `public.market_data_cache`, `public.price_history` y `public.news_embeddings` tienen **RLS deshabilitado**; el resto de tablas de usuario (`user_profiles`, `user_preferences`, `portfolios`, ...) sí lo tienen habilitado con políticas.
- **Clasificación:** DB-HEAVY pequeña (ruta especificada por el humano — sin pipeline `feature-dev.md` completo).
- **Estado:** ✅ **APLICADA 2026-07-04** (migración `enable_rls_public_cache_tables` vía MCP `apply_migration`, tras conectar el humano el MCP de Supabase). Alcance ampliado a **4 tablas**: el advisor marcaba también `public.news_articles` (mismo ERROR `rls_disabled_in_public`) — ver §5.

---

## 1. Análisis de impacto

### 1.1 ¿Quién accede a estas 3 tablas?

**Nadie en el código actual.** Verificado con búsqueda exhaustiva en el repo:

- `proyecto/src/backend/` — **cero referencias**. El único modelo SQLAlchemy de datos de mercado/noticias es `news_articles` (`models/news.py`). La "caché de mercado" del backend es en memoria (`services/market_cache.py`, `cachetools.TTLCache`), no una tabla.
- `proyecto/src/frontend/` — **cero referencias**. El frontend usa `supabase-js` solo para Auth; no consulta estas tablas vía API REST.
- Las únicas menciones en el repo son documentales: listas de exclusión GDPR (export/delete) en `progress/db_auth.md`, `docs/specs/auth-frontend.md` y `tests/backend/api/test_user.py` — las tratan como "datos públicos/caché no personales".

Conclusión: son tablas del esquema canónico v1.6 creadas en Supabase (SQL editor) pero **aún no usadas por la aplicación**. Reservadas para futuro (caché de mercado persistente, histórico de precios, embeddings de noticias).

### 1.2 ¿Afecta habilitar RLS al backend?

**No, por dos motivos independientes:**

1. **El backend no consulta estas tablas** (§1.1). Riesgo de regresión funcional: nulo.
2. Aunque las consultara: el backend conecta vía **Session Pooler con usuario `postgres.<project-ref>`** (rol `postgres`, ver `decisions-log.md` 2026-07-03). En Supabase el rol `postgres` es el **propietario** de las tablas creadas por SQL editor/migraciones, y en PostgreSQL **el owner de una tabla hace bypass de RLS** salvo que se use `FORCE ROW LEVEL SECURITY`. La migración **NO usa FORCE** precisamente por esto. (El rol `service_role` hace bypass adicionalmente por el atributo `BYPASSRLS`.)

Este es el mismo razonamiento ya validado en `db_profile-personal-data.md` §RLS para F-015.

### 1.3 ¿Cuál es el riesgo actual (RLS deshabilitado)?

Con RLS deshabilitado y los grants por defecto de Supabase, **cualquiera con la anon key pública** (embebida en el bundle del frontend) puede hacer `SELECT/INSERT/UPDATE/DELETE` sobre esas 3 tablas vía la API REST (PostgREST). Aunque hoy están vacías/sin uso, es superficie de abuso gratuita (escritura arbitraria, relleno de storage, envenenamiento de una futura caché). Habilitar RLS sin políticas cierra ese agujero (deny-by-default para `anon`/`authenticated`).

### 1.4 Decisión de políticas

**Sin políticas** (deny-by-default). Justificación:

- Ningún cliente accede vía REST hoy → cualquier política sería privilegio sin consumidor (mínimo privilegio).
- Si en el futuro el frontend necesitara leerlas vía REST, se añadiría entonces una política de solo lectura: `CREATE POLICY "public read" ON public.<tabla> FOR SELECT TO anon, authenticated USING (true);` — decisión diferida hasta que exista el caso de uso.

---

## 2. Migración propuesta

Nombre sugerido para `apply_migration` (MCP Supabase): `enable_rls_public_cache_tables`

```sql
-- Habilita RLS en tablas de datos públicos/caché sin uso actual por la app.
-- Sin políticas: deny-by-default para anon/authenticated (API REST).
-- IMPORTANTE: NO usar FORCE ROW LEVEL SECURITY — el backend conecta con el rol
-- postgres (owner de las tablas) y debe conservar el bypass de RLS.

ALTER TABLE public.market_data_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_history     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_embeddings   ENABLE ROW LEVEL SECURITY;
```

**Rollback:**

```sql
ALTER TABLE public.market_data_cache DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_history     DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_embeddings   DISABLE ROW LEVEL SECURITY;
```

### Opcional (defensa en profundidad, NO incluido por defecto)

Revocar además los grants directos de los roles de la API REST — independiente de RLS:

```sql
REVOKE ALL ON TABLE public.market_data_cache, public.price_history, public.news_embeddings
  FROM anon, authenticated;
```

Reversible con `GRANT`. Se puede omitir: con RLS habilitado y sin políticas el acceso ya queda denegado.

---

## 3. Verificación

### 3.1 Antes de aplicar (confirmar supuestos del análisis)

```sql
-- (a) Atributos de los roles: se espera service_role con rolbypassrls=true,
--     postgres con rolsuper=false (el bypass del backend es por ownership, no por atributo)
SELECT rolname, rolsuper, rolbypassrls
FROM pg_roles
WHERE rolname IN ('postgres', 'service_role', 'anon', 'authenticated');

-- (b) Owner y estado RLS de las tablas: se espera owner=postgres, relrowsecurity=false
SELECT relname, relowner::regrole AS owner, relrowsecurity, relforcerowsecurity
FROM pg_class
WHERE relnamespace = 'public'::regnamespace
  AND relname IN ('market_data_cache', 'price_history', 'news_embeddings', 'news_articles');
```

⚠️ Si el owner NO fuera `postgres`, el punto 2 de §1.2 no aplicaría — revisar antes de aplicar (el punto 1 seguiría haciendo el riesgo nulo).

### 3.2 Después de aplicar

1. Repetir la query (b): `relrowsecurity = true`, `relforcerowsecurity = false` en las 3 tablas.
2. REST con anon key debe denegar/devolver vacío:
   `curl "https://<supabase-project-ref>.supabase.co/rest/v1/market_data_cache?select=*" -H "apikey: <anon>" -H "Authorization: Bearer <anon>"`
3. Smoke del backend en producción: `GET /api/user/me` con sesión real → 200 (regresión de conexión BD).
4. Re-ejecutar el advisor de Supabase: los 3 avisos de RLS deben desaparecer.

---

## 4. Hallazgo colateral

`news_articles` la crea el backend vía `Base.metadata.create_all` (rol `postgres` del pooler) y **sí la consulta el backend**. Si el advisor no la marcó, tiene RLS habilitado; si en una revisión futura apareciera marcada, aplica exactamente el mismo patrón (ENABLE sin FORCE, sin políticas) y el backend seguiría funcionando por ownership. La query (b) de §3.1 ya la incluye para comprobarlo de paso.

---

## 5. Resultado de la aplicación (2026-07-04)

### Verificación pre-aplicación (en vivo, MCP `execute_sql`)

- Roles: `postgres` → `rolsuper=false`, **`rolbypassrls=true`** (en este proyecto el bypass del backend está garantizado por partida doble: atributo + ownership); `service_role` → `rolbypassrls=true`; `anon`/`authenticated` → `false`.
- Las 4 tablas (`market_data_cache`, `price_history`, `news_embeddings`, `news_articles`): owner `postgres`, `relrowsecurity=false`.
- `get_advisors(security)`: **4 ERROR** `rls_disabled_in_public` — las 3 previstas **más `news_articles`** (confirmó el §4). Frontend verificado sin ninguna query `.from(...)` de supabase-js → se amplió la migración a las 4 tablas (mismo patrón, riesgo idéntico y verificado nulo).

### Migración aplicada

`enable_rls_public_cache_tables` — el SQL de §2 más `ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;`.

### Verificación post-aplicación

| Check | Resultado |
|---|---|
| `relrowsecurity` en las 4 tablas | ✅ `true` (y `relforcerowsecurity=false`) |
| Advisor security re-ejecutado | ✅ Los 4 ERROR `rls_disabled_in_public` desaparecen. Quedan 4 INFO `rls_enabled_no_policy` — **estado deseado** (deny-by-default documentado en §1.4) |
| Smoke backend producción | ✅ `GET /api/v1/health` → 200; `GET /api/v1/news/recent?limit=2` → 200 `{"results":[]}` — consistente con lectura BD correcta de tabla vacía (el fallback yfinance habría devuelto artículos), es decir, el bypass RLS del rol `postgres` funciona |
| Contenido de las tablas | Las 4 tablas tienen 0 filas (sin datos que proteger a posteriori; el agujero se cierra antes de que se usen) |

### Avisos restantes del advisor (fuera de alcance, preexistentes)

- WARN `function_search_path_mutable` en `public.set_cache_expires_at` ([remediation](https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable))
- WARN `auth_leaked_password_protection` deshabilitado ([remediation](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)) — **deuda aceptada 2026-07-04:** al intentar activarla, Supabase respondió "available on Pro Plans and up"; no disponible en el plan Free. Ver `workspace_state.md` §4.
