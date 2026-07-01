# supabase.md — Patrones PostgreSQL / Supabase

Skill de dominio para proyectos que usan PostgreSQL en Supabase. Aplica cuando el stack incluye Supabase como proveedor de base de datos (ver `stack-tecnico.md`).

**Origen:** patrones adaptados de `postgres-best-practices` (crédito: equipo Supabase, MIT).

---

## Cuándo usar

| Agente | Cuándo |
|---|---|
| `spec-architect`, `architect` | Diseño de esquema BD, modelos, migraciones Alembic |
| `database-reviewer` | Diseño, revisión y optimización de esquemas, queries y migraciones |
| `developer` | Implementar queries SQLAlchemy, modelos, migraciones |
| `code-auditor` | Refactor de código BD, revisar queries e índices |
| `reviewer` | Revisión funcional de cambios BD |
| `security-auditor` | Auditoría de seguridad BD (RLS, permisos, secretos) |

## Cuándo NO usar

- Stack no usa PostgreSQL / Supabase
- Feature sin cambios en BD (solo lógica de aplicación)
- Proyecto con otra BD (Oracle, MySQL, etc.)

---

## 1. Tipos de dato PostgreSQL

```sql
-- RECOMENDADO
id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY
email         text NOT NULL
created_at    timestamptz DEFAULT now()
is_active     boolean DEFAULT true
price         numeric(10,2)
metadata      jsonb DEFAULT '{}'::jsonb
tags          text[] DEFAULT '{}'

-- EVITAR
id            int              -- Overflow a 2.1B
email         varchar(255)     -- Límite artificial
created_at    timestamp        -- Sin timezone → bugs
is_active     varchar(5)       -- Usar boolean
price         float            -- Pérdida de precisión
```

En SQLAlchemy:

```python
from sqlalchemy import BigInteger, Text, Boolean, Numeric
from sqlalchemy.dialects.postgresql import TIMESTAMP, JSONB

id = mapped_column(BigInteger, primary_key=True)
email = mapped_column(Text, nullable=False)
created_at = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())
is_active = mapped_column(Boolean, default=True)
price = mapped_column(Numeric(10, 2))
metadata = mapped_column(JSONB, default=dict)
```

## 2. Índices

### Índices en columnas WHERE y JOIN

```sql
-- MAL: FK sin índice
CREATE TABLE orders (
  id bigint PRIMARY KEY,
  user_id bigint REFERENCES users(id)
  -- Missing index!
);

-- BIEN: índice en FK
CREATE INDEX orders_user_id_idx ON orders (user_id);
```

### Índices compuestos (equidad primero, rango después)

```sql
-- BIEN: columna de igualdad primero
CREATE INDEX orders_status_created_idx ON orders (status, created_at);
```

En SQLAlchemy:

```python
class Order(Base):
    __tablename__ = "orders"
    __table_args__ = (
        Index("orders_user_id_idx", "user_id"),
        Index("orders_status_created_idx", "status", "created_at"),
    )
```

### Tipos de índice

| Tipo | Uso | Operadores |
|---|---|---|
| **B-tree** (default) | Igualdad, rango | `=`, `<`, `>`, `BETWEEN`, `IN` |
| **GIN** | Arrays, JSONB, full-text | `@>`, `?`, `@@` |
| **BRIN** | Time-series grandes | Rangos en datos ordenados |
| **Hash** | Igualdad sola | `=` |

## 3. Paginación con cursor (evitar OFFSET)

```sql
-- MAL: OFFSET se vuelve lento con profundidad
SELECT * FROM products ORDER BY id LIMIT 20 OFFSET 199980;

-- BIEN: cursor-based (siempre O(1))
SELECT * FROM products WHERE id > 199980 ORDER BY id LIMIT 20;
```

En SQLAlchemy:

```python
# MAL
stmt = select(Product).order_by(Product.id).offset(offset).limit(limit)

# BIEN (cursor)
stmt = select(Product).where(Product.id > last_id).order_by(Product.id).limit(limit)
```

## 4. N+1 Queries

```python
# MAL: N+1
users = await session.execute(select(User))
for user in users.scalars():
    orders = await session.execute(
        select(Order).where(Order.user_id == user.id)
    )

# BIEN: joinedload / selectinload
stmt = select(User).options(selectinload(User.orders))
users = await session.execute(stmt)
```

## 5. Row Level Security (RLS) — si usas Supabase Auth

Solo aplica si el proyecto usa Supabase Auth directamente (no aplica si la auth es vía FastAPI propia).

```sql
-- Activar RLS
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders FORCE ROW LEVEL SECURITY;

-- Política con patrón optimizado (SELECT wrapper, 100x más rápido)
CREATE POLICY orders_user_policy ON orders
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Indexar columna de la política
CREATE INDEX orders_user_id_idx ON orders (user_id);
```

## 6. Conexión Supabase (pooling & SSL)

```python
# Configuración recomendada para SQLAlchemy async en Supabase
engine = create_async_engine(
    DATABASE_URL,  # postgresql+asyncpg://postgres:@db.xxx.supabase.co:5432/postgres?ssl=require
    pool_size=5,
    max_overflow=10,
    pool_pre_ping=True,
    pool_recycle=1800,  # 30 min (pool de Supabase timeout ~15 min)
)
```

**Nota Render + Supabase:** el backend Render se duerme a los 15 min. Usar `pool_pre_ping=True` para detectar conexiones muertas al despertar.

## 7. Estrategia de migraciones (Alembic)

```bash
# Crear migración
alembic revision --autogenerate -m "descripcion"

# Aplicar migraciones
alembic upgrade head

# Revertir última migración
alembic downgrade -1
```

Reglas:
- **Una migración por feature** (no una por cambio de columna)
- **No editar migraciones ya aplicadas** — crear nueva migración
- `autogenerate` es guía: revisar siempre el output antes de aplicar

## 8. Concurrencia

### Transacciones cortas

```python
# MAL: mantener lock durante llamada externa
async with session.begin():
    order = await session.get(Order, order_id, with_for_update=True)
    # llamada HTTP aquí... 5 segundos!
    order.status = "paid"

# BIEN: API call fuera de la transacción
payment = await payment_service.charge(order_id)  # fuera de tx
async with session.begin():
    order = await session.get(Order, order_id, with_for_update=True)
    order.status = "paid"
    order.payment_id = payment.id
```

### SKIP LOCKED para workers

```python
# Procesar cola sin contención
subq = (
    select(Job.id)
    .where(Job.status == "pending")
    .order_by(Job.created_at)
    .limit(1)
    .with_for_update(skip_locked=True)
)
stmt = (
    update(Job)
    .where(Job.id.in_(subq))
    .values(status="processing", worker_id=worker_id, started_at=func.now())
    .returning(Job)
)
```

## 9. Full-Text Search (PostgreSQL)

```sql
-- Crear índice GIN para búsqueda textual
ALTER TABLE products ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (to_tsvector('spanish', coalesce(name, '') || ' ' || coalesce(description, ''))) STORED;

CREATE INDEX products_search_idx ON products USING GIN(search_vector);

-- Consultar
SELECT * FROM products
WHERE search_vector @@ plainto_tsquery('spanish', 'termino busqueda');
```

## 10. Monitoreo (pg_stat_statements)

Requiere extensión habilitada en Supabase (SQL Editor):

```sql
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
```

Queries útiles:

```sql
-- Queries lentas
SELECT query, mean_exec_time, calls
FROM pg_stat_statements
ORDER BY mean_exec_time DESC LIMIT 10;

-- Tamaño de tablas
SELECT relname, pg_size_pretty(pg_total_relation_size(relid))
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC;

-- Uso de índices
SELECT indexrelname, idx_scan, idx_tup_read
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;
```

---

## Checklist de revisión

- [ ] Tipos de dato correctos (bigint, text, timestamptz, numeric, jsonb)
- [ ] Columnas WHERE/JOIN indexadas
- [ ] Índices compuestos en orden correcto (equidad → rango)
- [ ] FKs tienen índice
- [ ] Sin patrón N+1 (usar eager loading)
- [ ] Paginación cursor-based (no OFFSET en tablas grandes)
- [ ] RLS activado y columnas indexadas (si aplica Supabase Auth)
- [ ] `pool_pre_ping=True` para Render + Supabase
- [ ] Transacciones cortas (sin API calls dentro)
- [ ] Migraciones revisadas antes de aplicar

---

*Patrones adaptados de Supabase Agent Skills / postgres-best-practices (crédito: Supabase team, MIT License).*
