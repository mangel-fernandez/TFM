---
name: database-migrations
description: Migration patterns for Alembic + SQLAlchemy + PostgreSQL — expand-contract, concurrent indexes, batch backfills, zero-downtime, rollback strategies.
origin: adapted from ECC database-migrations skill (credito: ECC team)
---

# Database Migrations (Alembic)

Pautas para migraciones seguras, reversibles y sin downtime en proyectos FastAPI + SQLAlchemy + PostgreSQL.

## Core Principles

1. **Cada cambio es una migración** — nunca alterar producción manualmente
2. **Forward-only en producción** — rollbacks se hacen con nueva migración, no `downgrade`
3. **Schema y data separados** — nunca mezclar DDL y DML en una migración
4. **Probar contra datos tamaño producción** — lo que funciona en 100 filas puede bloquear en 10M
5. **Inmutables una vez deployadas** — no editar migraciones ya aplicadas en producción

## Alembic Workflow

```bash
# Autogenerar migración desde modelos SQLAlchemy
alembic revision --autogenerate -m "add_user_avatar"

# Revisar el SQL generado antes de aplicar
alembic upgrade HEAD --sql

# Aplicar migraciones
alembic upgrade head

# Rollback (solo dev)
alembic downgrade -1

# Ver estado
alembic current
alembic history
```

### Configuracion Recomendada

```python
# alembic/env.py
from app.core.config import settings
from app.models import Base  # SQLAlchemy Base con todos los modelos

target_metadata = Base.metadata

# Conexion asincrona para FastAPI async
from sqlalchemy.ext.asyncio import create_async_engine

def run_migrations_online():
    connectable = create_async_engine(settings.DATABASE_URL)
    # ... configuracion estandar
```

## Migration Safety Checklist

- [ ] Migration tiene `upgrade()` y `downgrade()` (o `down_revision` irreversible)
- [ ] Sin full table locks en tablas grandes (usar operaciones concurrentes)
- [ ] Columnas nuevas tienen default o son nullable (nunca `NOT NULL` sin default)
- [ ] Indices creados concurrentemente en tablas existentes
- [ ] Data backfill es migracion separada del schema
- [ ] Probado contra copia de datos reales
- [ ] Rollback plan documentado

## PostgreSQL Patterns (Alembic)

### Añadir Columna

```python
def upgrade():
    # GOOD: nullable, sin lock
    op.add_column("users", sa.Column("avatar_url", sa.Text(), nullable=True))

    # GOOD: con default (Postgres 11+ instantaneo, sin rewrite)
    op.add_column("users", sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")))

    # BAD: NOT NULL sin default en tabla existente (rewrite completo)
    op.add_column("users", sa.Column("role", sa.Text(), nullable=False))
```

### Añadir Indice Sin Downtime

```python
def upgrade():
    # BAD: bloquea escrituras en tablas grandes
    op.create_index("idx_users_email", "users", ["email"])

    # GOOD: non-blocking, permite escrituras concurrentes
    # NOTA: CONCURRENTLY no puede ejecutarse dentro de transaccion.
    # Alembic por defecto envuelve todo en transaccion:
    with op.get_context().autocommit_block():
        op.execute("CREATE INDEX CONCURRENTLY idx_users_email ON users (email)")
```

### Renombrar Columna (Zero-Downtime)

Usar expand-contract — nunca renombrar directamente:

```python
# Step 1: Añadir nueva columna (migracion 001)
def upgrade():
    op.add_column("users", sa.Column("display_name", sa.Text(), nullable=True))

# Step 2: Backfill (migracion 002, data migration)
def upgrade():
    op.execute("""
        UPDATE users
        SET display_name = username
        WHERE display_name IS NULL
    """)

# --- Deploy app que escribe en ambos ---

# Step 3: Dejar de escribir en columna antigua, eliminarla (migracion 003)
def upgrade():
    op.drop_column("users", "username")
```

### Eliminar Columna

```python
# Step 1: Remover todas las referencias en codigo de la app
# Step 2: Deploy app sin la columna
# Step 3: Eliminar columna
def upgrade():
    op.drop_column("orders", "legacy_status")
```

### Cambiar Tipo de Columna

```python
# BAD: bloquea toda la tabla
op.alter_column("users", "id", type_=sa.BigInteger())

# GOOD: tres pasos
# 1. Añadir nueva columna
# 2. Backfill con batch
# 3. Dropear columna antigua + renombrar
```

## Data Migrations (Backfill)

Schema y data SIEMPRE separados. Las migraciones de datos van en ficheros independientes.

```python
"""migration data — 002_backfill_display_names.py"""

def upgrade():
    conn = op.get_bind()
    batch_size = 10000
    while True:
        result = conn.execute(sa.text("""
            UPDATE users
            SET display_name = username
            WHERE id IN (
                SELECT id FROM users
                WHERE display_name IS NULL
                LIMIT :limit
                FOR UPDATE SKIP LOCKED
            )
            RETURNING id
        """), {"limit": batch_size})
        if result.rowcount == 0:
            break


def downgrade():
    # Data migration — no reversal needed
    pass
```

## Zero-Downtime Migration Strategy (Expand-Contract)

```
Fase 1: EXPAND
  - Añadir columna/tabla nueva (nullable o con default)
  - Deploy: app escribe en AMBAS (antigua y nueva)
  - Backfill datos existentes

Fase 2: MIGRATE
  - Deploy: app LEE de nueva, escribe en AMBAS
  - Verificar consistencia

Fase 3: CONTRACT
  - Deploy: app solo usa NUEVA
  - Dropear columna/tabla antigua en migracion separada
```

### Timeline Ejemplo

```
Dia 1: Migration añade new_status (nullable)
Dia 1: Deploy app v2 — escribe en status y new_status
Dia 2: Backfill migration para filas existentes
Dia 3: Deploy app v3 — lee de new_status, escribe en ambas
Dia 7: Migration dropea status antiguo
```

## Indices Concurrentes en Alembic

Alembic no soporta `CREATE INDEX CONCURRENTLY` nativamente. Usar `autocommit_block`:

```python
def upgrade():
    with op.get_context().autocommit_block():
        op.execute(
            "CREATE INDEX CONCURRENTLY idx_users_created_at "
            "ON users (created_at DESC) "
            "WHERE is_active = true"
        )
```

## Anti-Patterns

| Anti-Pattern | Por que falla | Mejor enfoque |
|---|---|---|
| SQL manual en produccion | Sin audit trail, no repetible | Siempre migration files |
| Editar migraciones ya deployadas | Drift entre entornos | Crear nueva migracion |
| NOT NULL sin default | Lock total de tabla | Añadir nullable, backfill, luego constraint |
| Indice inline en tabla grande | Bloquea escrituras | `CREATE INDEX CONCURRENTLY` |
| Schema + data en una migracion | Dificil rollback, transaccion larga | Migraciones separadas |
| Drop columna antes de remover codigo | App falla columna faltante | Remover codigo primero, luego drop |
| `alter_column` para cambiar tipo | Bloquea tabla entera | Add + backfill + drop + rename |
