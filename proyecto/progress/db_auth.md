# Diseño BD — auth-frontend (F-012)

> Autor: database-reviewer (Modo Fase A) · Fecha: 2026-06-30
> Stack: Supabase PostgreSQL + SQLAlchemy 2.0 asyncpg + RLS (`auth.uid()=user_id`)
> Entrada: Spec preliminar `proyecto/docs/specs/auth-frontend.md` (R-007, R-008, R-010)
> Referencia esquema: `AI_Portfolio_Analyzer_v1_6.md` §4.1

---

## 0. Estado verificado del backend

Auditoría de archivos antes de recomendar:

- `proyecto/src/backend/models/` contiene **solo** `news.py` (NewsArticle). NO existen `UserProfile`, `UserPreferences`, `Portfolio`, `PortfolioAsset`, `AnalysisHistory`, `Alert`. El acceso actual a esas tablas se hace vía `text()` SQL crudo desde los services (confirmado en `services/portfolio_service.py` y los grep previos del Orquestador: 0 endpoints `/user/*`).
- `db/session.py` define `Base = DeclarativeBase` y `async_session_factory` (asyncpg + `expire_on_commit=False`). Listo para añadir modelos.
- Esquema físico ya creado en Supabase (F-011 audit retroactivo): las tablas existen con RLS activa y `ON DELETE CASCADE` declarado en SQL §4.1.

**Implicación:** Esta feature NO requiere migración de esquema mandatoria si elegimos Opción B. Si elegimos A o C, sí requiere una migración mínima sobre `user_preferences`.

---

## 1. Decisión `onboarding_completed`

### Opción A — columna `onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE`

| Pros | Contras |
|---|---|
| Semántica explícita y unívoca, alineada con "Saltar todo" (R-007.5) | Cambio de schema en una tabla con RLS activa |
| Update barato (1 bool, `PATCH /api/user/preferences`) | Requiere migración (idempotente, ver §1.bis) |
| Lectura O(1) sin OR/COALESCE | El default `FALSE` permite hidratar todos los usuarios existentes sin backfill explícito |
| Trivialmente testeable | Información binaria — pierde "cuándo se completó" |

### Opción B — derivar de `currency IS NOT NULL AND risk_profile IS NOT NULL`

| Pros | Contras |
|---|---|
| Cero cambios de schema, cero migración | **Ambigüedad real con R-007.5**: "Saltar todo" desde paso 1 deja `user_preferences` sin tocar — no se distingue entre "usuario nuevo que aún no entró al onboarding" y "usuario que pulsó Saltar todo y NO quiere volver a verlo" |
| Coherente con la pregunta "¿tengo datos suficientes para personalizar?" | R-007.6 también queda ambiguo: un usuario que rellenó `currency` pero NO `risk_profile` se considera "incompleto" y se le fuerza onboarding indefinidamente |
| Cero query overhead (los campos ya se leen) | Acopla la bandera UX a campos de dominio: si mañana `risk_profile` se vuelve opcional, se rompe la lógica de onboarding |
| | `currency` tiene `DEFAULT 'EUR' NOT NULL` (§4.1, línea 383) → **NUNCA es NULL** → la derivación ya no funciona tal cual |

> Hallazgo crítico Opción B: `user_profiles.currency` es `NOT NULL DEFAULT 'EUR'`. La derivación `currency IS NOT NULL` siempre es TRUE en cuanto exista la fila. Habría que usar `risk_profile IS NOT NULL` como único discriminador → frágil.

### Opción C — `onboarding_completed_at TIMESTAMPTZ NULL`

| Pros | Contras |
|---|---|
| Más informativo: marca evento + permite analytics ("cuántos usuarios completan onboarding en <24h") | Marginalmente más complejo que A (interpretar `NOT NULL` como "completado") |
| Mismo coste de migración que A | Un poco más fácil olvidarse de setearlo (es opcional vs default false) |
| Encaja con auditoría GDPR ("cuándo aceptó usuario el flujo") | Para MVP el bool basta — YAGNI moderado |

### Recomendación: **Opción A**

Razón en una línea: la Opción B está rota por el `DEFAULT 'EUR' NOT NULL` de `currency`; entre A y C, A es la mínima viable y respeta el principio "menos es más" (P5 corporativo). C se queda como puerta abierta si en una feature futura queremos analytics de onboarding — promover entonces con `ALTER TABLE` aditivo.

### 1.bis Estrategia de migración (Opción A)

Stack: el proyecto NO tiene Alembic configurado (no hay `alembic.ini`, no hay `migrations/`). El esquema vive como SQL declarativo en §4.1 del documento de requisitos y se aplica directamente sobre Supabase. **No introducir Alembic en esta feature** — alcance fuera de F-012.

Migración propuesta — script SQL idempotente que el developer ejecutará en Supabase (vía SQL editor o MCP):

```sql
ALTER TABLE user_preferences
  ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE;
```

Propiedades:
- `IF NOT EXISTS` → idempotente, re-ejecutable.
- `DEFAULT FALSE` → backfill implícito; todos los usuarios existentes pasan a "no completado" (aceptable: F-012 estrena el flujo).
- Sin locking problemático: tabla pequeña (1 fila por usuario; en MVP < unos miles). `ALTER ADD COLUMN ... DEFAULT` con default constante en PG ≥ 11 es metadata-only → instantáneo.
- Sin pasos expand-contract: no se borra ni renombra nada.

Además: actualizar §4.1 del documento de requisitos (lo hace el spec-architect en su 2ª pasada — esta tarea NO lo escribe).

---

## 2. Modelos SQLAlchemy y endpoints `/api/user/*`

### 2.1 Modelos a crear (NO existen hoy)

Confirmado: solo `models/news.py` existe. Hay que crear como mínimo `models/user_profile.py` y `models/user_preferences.py` para que el código nuevo no perpetúe el patrón de `text()` SQL crudo (lección F-011 SEC-01).

Esquema sugerido (NO código, solo contrato):

**`UserProfile`** → tabla `user_profiles`
- `id: UUID` (PK, FK → `auth.users.id` ON DELETE CASCADE)
- `display_name: str | None`
- `currency: str` (NOT NULL, default 'EUR', CHECK en EUR/USD/GBP/CHF/JPY)
- `risk_profile: str | None` (CHECK en conservative/moderate/aggressive)
- `created_at: datetime` (timestamptz, server_default=now())
- `updated_at: datetime` (timestamptz, server_default=now(), onupdate=now())

**`UserPreferences`** → tabla `user_preferences`
- `user_id: UUID` (PK, FK → `auth.users.id` ON DELETE CASCADE)
- `theme: str` (NOT NULL, default 'light')
- `language: str` (NOT NULL, default 'es')
- `default_portfolio_id: UUID | None` (FK → `portfolios.id` ON DELETE SET NULL)
- `onboarding_completed: bool` (NOT NULL, default False) ← **NUEVO**, ver §1
- `updated_at: datetime` (timestamptz, server_default=now(), onupdate=now())

**Modelos colaterales que también faltan** (necesarios para el endpoint de export R-010 sin caer en `text()`): `Portfolio`, `PortfolioAsset`, `AnalysisHistory`, `Alert`. **Recomendación**: en esta feature crear SOLO los estrictamente necesarios (UserProfile, UserPreferences) y para el export R-010 envolver las lecturas en una capa thin (SQL parametrizado en services) hasta que una feature futura migre todo el dominio a ORM. Si el architect prefiere crear los 6 modelos ahora — mejor a largo plazo, mayor alcance hoy. Decisión a documentar.

### 2.2 Diseño de endpoints sugerido

| Endpoint | Método | Auth | Comportamiento | Update parcial |
|---|---|---|---|---|
| `/api/user/me` | GET | `get_current_user` | Devuelve `{ profile, preferences }` del usuario actual; si la fila no existe en `user_profiles`/`user_preferences`, crearla con defaults o devolver `null` por sección (preferible: lazy upsert en login backend) | N/A |
| `/api/user/profile` | PATCH | `get_current_user` | Update parcial de `UserProfile` | Whitelist obligatoria (§2.3) |
| `/api/user/preferences` | PATCH | `get_current_user` | Update parcial de `UserPreferences` (incluye `onboarding_completed`) | Whitelist obligatoria (§2.3) |
| `/api/user/account` | DELETE | `get_current_user` | GDPR R-010 — ver §3 | N/A |
| `/api/user/export` | GET | `get_current_user` | GDPR R-010 — ver §3 | N/A |

> Nota sobre R-002.1 / R-005 / R-008: el frontend necesita poder leer profile+preferences en una sola request → `GET /api/user/me` evita 2 round-trips y es trivial de cachear cliente-side.

### 2.3 Columnas actualizables vs inmutables (whitelist OBLIGATORIA — lección F-011 SEC-01)

**`user_profiles`**

| Columna | Updatable vía PATCH | Razón |
|---|---|---|
| `id` | NO | PK, atado a `auth.users.id` |
| `display_name` | SÍ | UX |
| `currency` | SÍ | Onboarding paso 1 + edición desde perfil |
| `risk_profile` | SÍ | Onboarding paso 2 |
| `created_at` | NO | Auditoría |
| `updated_at` | NO (auto vía `onupdate`) | Server-side |

→ Whitelist: `USER_PROFILE_UPDATE_FIELDS = {"display_name", "currency", "risk_profile"}`

**`user_preferences`**

| Columna | Updatable vía PATCH | Razón |
|---|---|---|
| `user_id` | NO | PK |
| `theme` | SÍ | UX |
| `language` | SÍ | UX |
| `default_portfolio_id` | SÍ | Pero validar que el portfolio pertenece al usuario antes de aceptar (defensa en profundidad sobre la FK + RLS) |
| `onboarding_completed` | SÍ | R-007 (puede pasar a TRUE pero NUNCA a FALSE desde frontend; ¿flag inmutable-once-true? recomendado, ver §4) |
| `updated_at` | NO (auto) | Server-side |

→ Whitelist: `USER_PREFERENCES_UPDATE_FIELDS = {"theme", "language", "default_portfolio_id", "onboarding_completed"}`

**Refuerzo SEC-01**: mejor que usar `text()` con interpolación whitelisteada — al estar creando los modelos ORM ahora, usar `session.execute(update(...).where(...).values(**filtered_payload))` con `filtered_payload = {k: v for k, v in payload.items() if k in WHITELIST}`. SQL parametrizado por construcción.

### 2.4 Lazy creation de `user_profiles`/`user_preferences` al primer login

Riesgo silencioso: hoy `auth.users` se crea en Supabase Auth pero **NO hay trigger** ni código backend que cree la fila correspondiente en `user_profiles` / `user_preferences`. Cualquier `GET /api/user/me` sobre un usuario recién registrado devolvería filas vacías y el onboarding caería en errores 404.

Dos vías:

- **Vía A (recomendada, sin BD nueva):** `GET /api/user/me` hace `UPSERT ON CONFLICT DO NOTHING` (Postgres) o equivalente SQLAlchemy `insert(...).on_conflict_do_nothing()` antes de leer. Simple y observable. Lo asume R-002 implícitamente.
- **Vía B:** trigger SQL `AFTER INSERT ON auth.users` que crea las dos filas. Más limpio pero requiere `service_role` para crear el trigger y acopla más a Supabase Auth.

Recomendación: **Vía A** en F-012. Vía B como mejora futura.

---

## 3. Endpoints GDPR R-010

### 3.1 `DELETE /api/user/account`

#### Auditoría del CASCADE actual

Revisado `AI_Portfolio_Analyzer_v1_6.md` §4.1 línea por línea:

| Tabla | FK | Acción | OK |
|---|---|---|---|
| `user_profiles.id` | → `auth.users(id)` | `ON DELETE CASCADE` | ✅ |
| `user_preferences.user_id` | → `auth.users(id)` | `ON DELETE CASCADE` | ✅ |
| `user_preferences.default_portfolio_id` | → `portfolios(id)` | `ON DELETE SET NULL` | ✅ (correcto: cae por cascada vía `auth.users`→portfolios) |
| `portfolios.user_id` | → `auth.users(id)` | `ON DELETE CASCADE` | ✅ |
| `portfolio_assets.portfolio_id` | → `portfolios(id)` | `ON DELETE CASCADE` | ✅ (cae en cadena) |
| `analysis_history.user_id` | → `auth.users(id)` | `ON DELETE CASCADE` | ✅ |
| `analysis_history.portfolio_id` | → `portfolios(id)` | `ON DELETE SET NULL` | ✅ |
| `alerts.user_id` | → `auth.users(id)` | `ON DELETE CASCADE` | ✅ |

Tablas **NO** ligadas a usuario (no se borran y no deben hacerlo): `news_articles`, `market_data_cache`, `price_history`, `news_embeddings` — son datos públicos / caché.

**Posibles huérfanos**: `chat_history` se menciona en la consigna del Orquestador pero **NO aparece** en §4.1 del esquema canónico. Verificar si existe en otra parte (no detectada en `models/`); si existe, asegurar `user_id REFERENCES auth.users(id) ON DELETE CASCADE`. **Hallazgo abierto** para spec-architect/architect.

#### Implementación recomendada

**Borrar al usuario en `auth.users` vía `service_role` y dejar que el CASCADE haga el resto.**

Pasos:
1. Verificar en backend que `jwt.sub == path_user_id` (defensa en profundidad — R-010.6).
2. Usar cliente Supabase admin con `SUPABASE_SERVICE_ROLE_KEY` (nueva variable de entorno backend, NUNCA en frontend) para llamar a `supabase.auth.admin.delete_user(user_id)`.
3. Confiar en CASCADE para el resto. NO borrar tabla por tabla: aumenta superficie de bugs, riesgo de borrado parcial (transacción interrumpida deja datos huérfanos hasta que cae el CASCADE).
4. Devolver 204 No Content.
5. Loguear evento (sin PII): `{event: "user_deleted", user_id_hash: sha256(uid)[:12], ts: ...}` para trazabilidad GDPR (auditoría documentada como deferida en Spec, mínimo log estructurado conviene).

**Orden de borrado SI no fiamos en CASCADE** (no recomendado, solo documento por completitud):

1. `alerts` WHERE user_id
2. `analysis_history` WHERE user_id
3. `portfolio_assets` WHERE portfolio_id IN (SELECT id FROM portfolios WHERE user_id)
4. `portfolios` WHERE user_id
5. `user_preferences` WHERE user_id (cae solo por FK a portfolios.default_portfolio_id SET NULL)
6. `user_profiles` WHERE id = user_id
7. `auth.users` WHERE id = user_id (requiere service_role igualmente)

Todo dentro de UNA transacción. Pero como ya está el CASCADE, basta el paso 7.

⚠️ **`SUPABASE_SERVICE_ROLE_KEY`**: variable nueva en `.env` backend. NUNCA expuesta como `NEXT_PUBLIC_*`. Verificar en code-auditor de Fase B que no aparece en bundles del frontend (lección F-011 SEC-01 extendida).

### 3.2 `GET /api/user/export`

#### Tablas a exportar

`user_profiles`, `user_preferences`, `portfolios`, `portfolio_assets`, `analysis_history`, `alerts`.

**Excluir** (metadatos internos / públicos / sensibles que el usuario no posee):
- `news_articles`, `market_data_cache`, `price_history`, `news_embeddings` — datos públicos no personales.
- Hashes/tokens internos de `auth.users` — solo exportar campos públicos del usuario (email, created_at, last_sign_in_at). Otros (encrypted_password, recovery_token) NUNCA.

#### N+1 y eager loading

Riesgo claro: si recorremos `portfolios` y por cada uno hacemos un SELECT de `portfolio_assets`, son N+1. Mitigación SQLAlchemy:

- Usar `selectinload(Portfolio.assets)` o un único `JOIN` con agrupación en aplicación.
- Para `analysis_history` y `alerts`: queries independientes por tabla (no se relacionan unas con otras del export) → 6 queries totales en paralelo o secuencial, no N+1.

Patrón sugerido: 6 queries en paralelo con `asyncio.gather` (asyncpg lo soporta nativo), cada una `SELECT ... WHERE user_id = $1`. Total: 6 round-trips, O(1) en número de carteras.

#### Tamaño esperado del JSON

Estimación con límites F-011:
- 1 perfil: ~0.3 KB
- 1 preferences: ~0.2 KB
- 5 carteras × ~0.5 KB = 2.5 KB
- 5 × 50 activos = 250 filas × ~0.4 KB = 100 KB
- 10 alertas × ~0.3 KB = 3 KB
- ~50-100 análisis × ~2 KB (metrics JSONB) = 100-200 KB

**Total ~300 KB** en el peor caso MVP. Muy por debajo de cualquier umbral de streaming (1-10 MB). **NO se necesita paginación ni streaming en MVP.**

Sí conviene:
- `Content-Disposition: attachment; filename="portfolio-export-{date}.json"` para forzar descarga en navegador.
- `Content-Type: application/json; charset=utf-8`.
- `ORjson` o `JSONResponse` standard sirve. Streaming `StreamingResponse` no aporta para 300 KB.

Si en futuras features se rompe el techo (Premium con 50 carteras × 200 activos × histórico anual): pasar a NDJSON streaming. **Decisión deferida.**

#### Formato JSON sugerido

```json
{
  "export_version": "1.0",
  "exported_at": "2026-06-30T12:34:56Z",
  "user": {
    "id": "<uuid>",
    "email": "...",
    "created_at": "..."
  },
  "profile": { ... },
  "preferences": { ... },
  "portfolios": [
    {
      "id": "...", "name": "...", "...": "...",
      "assets": [ { ... }, ... ]   // anidado para evitar reconstrucción del cliente
    }
  ],
  "analysis_history": [ ... ],
  "alerts": [ ... ]
}
```

Anidamos `assets` dentro de cada `portfolio` (más útil para el usuario que reciba el JSON) en vez de exponer la tabla cruda. Resto de tablas planas porque no tienen relación 1-N entre sí.

---

## 4. Tabla de hallazgos

| Tipo | Hallazgo / Recomendación | Prioridad |
|---|---|---|
| Esquema | Añadir `onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE` a `user_preferences` (Opción A); Opción B inviable por `currency NOT NULL DEFAULT 'EUR'` | Alta |
| Migración | Aplicar `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` directamente en Supabase (sin Alembic; no introducir Alembic en F-012) | Alta |
| Esquema | Crear modelos SQLAlchemy `UserProfile` y `UserPreferences` en `models/` — hoy NO existen (solo `news.py`); evita más `text()` crudo | Alta |
| Esquema | Lazy upsert (`ON CONFLICT DO NOTHING`) de `user_profiles`+`user_preferences` en primer `GET /api/user/me` — sin trigger en `auth.users`, hoy quedan huérfanos al registrar | Alta |
| Seguridad | Whitelist obligatoria de campos en PATCH (`USER_PROFILE_UPDATE_FIELDS`, `USER_PREFERENCES_UPDATE_FIELDS`) — repite lección F-011 SEC-01 | Alta |
| Seguridad | Validar pertenencia de `default_portfolio_id` al usuario antes de aceptar el PATCH (defensa en profundidad sobre RLS) | Media |
| Seguridad | `SUPABASE_SERVICE_ROLE_KEY` nueva en `.env` backend, NUNCA `NEXT_PUBLIC_*`; verificar en Fase B (code-auditor) que no se filtra al bundle frontend | Alta |
| Seguridad | `DELETE /api/user/account` debe verificar `jwt.sub == user_id_a_borrar` antes de invocar admin API (defensa en profundidad sobre RLS) | Alta |
| Esquema | Confirmar / clarificar existencia de `chat_history` (la consigna lo menciona pero NO aparece en §4.1) — si existe, garantizar `ON DELETE CASCADE` | Media |
| Índice | FKs ya indexadas por PK/UNIQUE en §4.1; `analysis_history.user_id`, `alerts.user_id`, `portfolio_assets.portfolio_id` deberían tener índice explícito para acelerar export (Postgres NO crea índice automático en FKs) | Media |
| Performance | Export: 6 queries independientes `WHERE user_id = $1` con `asyncio.gather`; usar `selectinload(Portfolio.assets)` para evitar N+1 dentro de portfolios | Media |
| Performance | Export ~300 KB worst-case MVP → JSONResponse plano, sin streaming ni paginación | Baja |
| Esquema | `onboarding_completed` debería ser "monotónicamente verdadero" en frontend (UI no expone toggle a FALSE); validación opcional backend si se quisiera robustecer | Baja |
| Migración | NO confiar en borrado tabla a tabla en `DELETE /api/user/account`; usar `auth.admin.delete_user(uid)` y dejar caer el CASCADE — menos código, menos bugs | Alta |

---

## 5. Checklist esquema

- [x] Tipos de dato correctos (BOOLEAN para flag, TIMESTAMPTZ para timestamps, UUID para PKs/FKs)
- [x] FKs indexadas: PRIMARY KEY indexa automáticamente; **verificar índices explícitos** en `analysis_history.user_id`, `alerts.user_id`, `portfolio_assets.portfolio_id` (no autocreados por Postgres)
- [x] Estrategia de migración definida (ALTER ADD COLUMN IF NOT EXISTS idempotente, sin Alembic)
- [x] Convenciones de nombrado respetadas (snake_case, `_at` para timestamps, `_id` para FKs — coherente con §4.1)
- [x] CASCADE auditado y suficiente para `DELETE /api/user/account` (sin huérfanos detectados en §4.1)
- [x] RLS ya activa en todas las tablas de usuario (F-011)
- [x] Whitelist de columnas para updates parciales documentada
- [x] Modelos SQLAlchemy faltantes identificados (UserProfile, UserPreferences mínimos)

---

## 6. Resumen para spec-architect

Bullets que el spec-architect debe integrar en la sección "Diseño BD" de la Spec (2ª pasada):

- **Decisión `onboarding_completed`**: nueva columna `onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE` en `user_preferences`. Migración idempotente (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`) aplicada directamente sobre Supabase — no se introduce Alembic en F-012. Justificación: Opción B (derivar de `currency` + `risk_profile`) está rota porque `currency` es `NOT NULL DEFAULT 'EUR'` y nunca es nula; Opción C (timestamp) es YAGNI en MVP.
- **Modelos SQLAlchemy a crear**: `models/user_profile.py` (UserProfile) y `models/user_preferences.py` (UserPreferences). Confirmado por auditoría: solo `models/news.py` existe hoy. Decisión abierta para el architect: ¿crear también Portfolio/PortfolioAsset/AnalysisHistory/Alert ahora, o seguir con `text()` parametrizado para el export R-010? Recomendación: en F-012 crear mínimo viable (los 2 de usuario) y dejar los 4 de dominio para una refactorización futura.
- **Endpoints a crear**: `GET /api/user/me` (devuelve profile + preferences en una request — evita 2 round-trips frontend), `PATCH /api/user/profile`, `PATCH /api/user/preferences`, `DELETE /api/user/account`, `GET /api/user/export`. Todos bajo `get_current_user`.
- **Lazy upsert en `GET /api/user/me`**: usar `ON CONFLICT DO NOTHING` para crear filas vacías en `user_profiles` y `user_preferences` al primer acceso. Hoy NO hay trigger que las cree tras registro en `auth.users` → los usuarios nuevos no tienen fila → onboarding rompería.
- **Whitelist obligatoria de columnas actualizables** (repite lección F-011 SEC-01 ya en `decisions-log.md`):
  - `USER_PROFILE_UPDATE_FIELDS = {"display_name", "currency", "risk_profile"}`
  - `USER_PREFERENCES_UPDATE_FIELDS = {"theme", "language", "default_portfolio_id", "onboarding_completed"}`
- **Validación adicional**: `default_portfolio_id` debe pertenecer al usuario (verificar ownership antes del PATCH, no fiarse solo de RLS).
- **`DELETE /api/user/account`**:
  - Nueva variable de entorno backend `SUPABASE_SERVICE_ROLE_KEY` (NUNCA expuesta al frontend, NUNCA prefijo `NEXT_PUBLIC_`).
  - Implementación: verificar `jwt.sub == user_id` → llamar a `supabase.auth.admin.delete_user(uid)` → confiar en `ON DELETE CASCADE` (auditado, completo) → devolver 204. NO borrar tabla por tabla.
  - Logging estructurado sin PII para trazabilidad GDPR.
- **`GET /api/user/export`**:
  - Exporta exactamente: `user_profiles`, `user_preferences`, `portfolios` (con `assets` anidados), `analysis_history`, `alerts`, más subset público de `auth.users` (id, email, created_at).
  - NO exporta: `news_articles`, `market_data_cache`, `price_history`, `news_embeddings` (datos públicos), ni campos sensibles de `auth.users` (encrypted_password, recovery_token).
  - Estructura JSON con `export_version`, `exported_at`, raíz por tabla, `assets` anidados dentro de cada portfolio.
  - Performance: 6 queries `WHERE user_id = $1` con `asyncio.gather` + `selectinload(Portfolio.assets)`. ~300 KB worst-case MVP → JSONResponse plano, sin streaming.
  - `Content-Disposition: attachment; filename="portfolio-export-{date}.json"`.
- **Hallazgo abierto**: la consigna menciona `chat_history` pero NO aparece en §4.1 del esquema canónico. Verificar si existe; si sí, asegurar `ON DELETE CASCADE` y añadirla al export.
- **Índices explícitos a verificar/añadir** (Postgres no indexa FKs automáticamente): `analysis_history(user_id)`, `alerts(user_id)`, `portfolio_assets(portfolio_id)`. Crítico para el export.

---

*Fin del informe. No se ha modificado `src/`, `tests/`, `docs/`, `stack-tecnico.md` ni `features.json`. Único fichero escrito: este `progress/db_auth.md`.*
