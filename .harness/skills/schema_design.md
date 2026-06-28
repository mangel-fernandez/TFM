# SKILL: schema design — modelos, endpoints y contratos

## Cuándo usar esta skill

El `spec-architect.md` la aplica durante la **Fase A** del pipeline feature-dev, tras definir los escenarios BDD y antes de que `qa-engineer.md` derive tests.

También puede usarla el `architect.md` cuando una feature requiere diseño explícito de contratos entre módulos (API pública, modelos compartidos, schemas de BD).

**No usar cuando:**
- La feature no toca modelos Pydantic, endpoints REST ni esquemas de BD.
- Hay una Spec existente con contratos ya definidos y la feature no los modifica.
- El stack no incluye FastAPI/Pydantic (adaptar al framework correspondiente).

## Prerequisitos

- `proyecto/stack-tecnico.md` completo (sección 7 marcada).
- Spec BDD en `proyecto/docs/specs/{name}.md` con escenarios `R-nnn` aprobados (GATE 1).
- `proyecto/src/` existente para leer modelos y endpoints actuales.

## Relación con el pipeline SDD+TDD

Esta skill NO sustituye los escenarios BDD ni genera tests. Produce el diseño de contratos (schemas Pydantic, endpoints REST, modelo de datos) que `developer.md` usará como referencia en Fase B.

## Pasos de ejecución

### Paso 1: Identificar el dominio de datos

1. Lee la Spec aprobada: ¿qué entidades del dominio aparecen? (activos, carteras, usuarios, etc.)
2. Para cada entidad, lista:
   - Atributos con tipo (string, int, float, datetime, enum, UUID, decimal)
   - Relaciones con otras entidades (1:1, 1:N, N:M)
   - Restricciones (unique, nullable, default, index)
   - Atributos opcionales vs obligatorios (derivado de los "Dado" en BDD)

### Paso 2: Diseñar modelos Pydantic (schemas de API)

1. Para cada entidad, define **tres variantes** de schema (nomenclatura estándar FastAPI):
   - `{Entidad}Create` — input al crear (sin id, sin fechas auto)
   - `{Entidad}Response` — output de lectura (con id, created_at, updated_at)
   - `{Entidad}Update` — input al modificar (todos los campos opcionales)
2. Aplica validaciones:
   - `Field(ge=0)` para valores no negativos (precios, cantidades)
   - `field_validator` para lógica de dominio (ticker formato, fechas coherentes)
   - `model_config = ConfigDict(from_attributes=True)` para ORM compat
3. Si el stack usa SQLAlchemy: distingue **models ORM** (tablas) de **schemas Pydantic** (API). Los ORM reflejan la BD; los Pydantic reflejan la API.

### Paso 3: Diseñar endpoints REST

1. Por cada entidad, define el CRUD estándar si aplica:
   - `POST /api/v1/{entidades}` → `{Entidad}Create` → `201 {Entidad}Response`
   - `GET /api/v1/{entidades}/{id}` → `200 {Entidad}Response`
   - `GET /api/v1/{entidades}` → `200 list[{Entidad}Response]` (con paginación si el volumen lo requiere)
   - `PUT /api/v1/{entidades}/{id}` → `{Entidad}Update` → `200 {Entidad}Response`
   - `DELETE /api/v1/{entidades}/{id}` → `204 No Content`
2. Para endpoints de negocio (no CRUD puro):
   - Nombre basado en acción: `POST /api/v1/{entidades}/{id}/calcular`, `POST /api/v1/{entidades}/analizar`
   - Input/output específicos (no reutilizar schemas CRUD)
3. Documenta códigos de error esperados por endpoint (400, 404, 422, 409, 500)

### Paso 4: Diseñar esquema de base de datos

1. Modelo relacional: tablas, columnas, tipos, PKs, FKs, índices, unique constraints.
2. Si aplica pgvector: columna `embedding VECTOR(1536)` + índice IVFFlat.
3. Migraciones: nombre descriptivo, ordenadas (ej. `001_initial`, `002_add_assets`).
4. Relaciona cada tabla con su entidad del Paso 1.

### Paso 5: Validar consistencia

1. Cada "Dado" de la Spec → ¿tiene modelo Pydantic que lo representa?
2. Cada "Cuando" → ¿tiene endpoint que lo sirve?
3. Cada "Entonces" → ¿tiene campo en el schema Response que lo devuelve?
4. Traza cualquier gap: escenario sin modelo, endpoint sin schema, campo sin cobertura.

### Paso 6: Persistir

1. `spec-architect.md` añade sección "Contratos de API" en la Spec en `proyecto/docs/specs/{name}.md`.
2. Puede persistir esquemas de ejemplo en `proyecto/docs/schemas/{name}.md` si la Spec se alarga demasiado.

## Salida esperada

```
## Contratos de API — {feature_name}

### Modelos Pydantic
- {Entidad}: {Create, Response, Update} — {atributos clave}

### Endpoints
| Método | Ruta | Input | Output | Errores |
|---|---|---|---|---|

### Base de datos
| Tabla | Columnas clave | Índices |
|---|---|---|

### Trazabilidad Spec ↔ Contratos
| R-nnn | Entidad | Endpoint | Coberto |
|---|---|---|---|
```

## Manejo de errores

| Situación | Acción |
|---|---|
| Stack no incluye FastAPI/Pydantic | Adaptar al framework real (Django Ninja, Express + Zod, etc.) |
| Contradicción entre Spec y contratos existentes | Documentar la discrepancia. El Orquestador decide si es GATE 1 (Spec) o retrabajo. |
| Feature sin modelos nuevos (solo lógica) | Saltar la skill — no producir contratos vacíos. |
| Spec ambigua sobre tipos o restricciones | Preguntar al humano vía Orquestador antes de asumir. |
