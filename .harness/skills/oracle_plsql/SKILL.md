---
name: oracle-plsql-implement
description: >
  Implementar SQL y PL/SQL Oracle con buenas prácticas de corrección, rendimiento,
  seguridad y mantenibilidad. Usar cuando developer.md escribe o modifica consultas,
  procedures, functions, packages, triggers o scripts en proyecto/src/ o proyecto/infra/
  y stack-tecnico.md indica Oracle, PL/SQL o capa de base de datos.
harness:
  version: 2
  agents: [developer, database-reviewer]
  pipeline_phase: Fase-B
  mandatory: conditional
  when:
    - stack-tecnico.md sección 1 incluye Oracle / PL/SQL / capa BD
    - El R-nnn activo requiere cambios en .sql, .pks, .pkb, .prc, .fnc, .trg
    - implement_to_pass.md afecta ficheros SQL/PL/SQL
  not_when:
    - Stack sin base de datos (ORM puro sin SQL embebido)
    - Solo migraciones generadas por herramienta sin edición manual
  requires:
    rules: [corporate-policies.md, sdd_tdd_workflow.md]
    skills: [implement_to_pass.md, escalate_scope.md]
  complements_sdd_tdd: true
---

# Skill: implementar Oracle SQL / PL/SQL (developer)

## Cuándo usar esta skill

Aplica **`developer.md`** dentro del ciclo TDD por `R-nnn`, **después** de `escalate_scope.md` y **junto con** `implement_to_pass.md`, cuando el código a escribir incluye SQL o PL/SQL.

**No sustituye** el test rojo — satisface el assert del `R-nnn` con SQL/PL/SQL correcto y seguro.

**No usar cuando:**

- El cambio es solo aplicación sin SQL (delegar solo `implement_to_pass.md`).
- Falta Spec o test para el comportamiento de BD → `escalate_scope.md`.

## Prerequisitos

- `R-nnn` activo y test en rojo asignado.
- `proyecto/stack-tecnico.md`: motor BD, esquema, convenciones de nombrado.
- `rules/corporate-policies.md` §2.2 — queries parametrizadas, sin secretos.

## Relación con el pipeline SDD+TDD

```
escalate_scope → implement_to_pass → [esta skill si hay SQL/PL/SQL] → loop_cycle → run-tests
```

Si el `R-nnn` implica objeto BD nuevo (tabla, package público, grant): **STOP** → `escalate_scope.md` (puede requerir Spec adicional o `architect.md`).

## Prioridades de implementación

1. **Corrección funcional** — hacer pasar el test del `R-nnn`.
2. **Control de errores** — `EXCEPTION`, sin `WHEN OTHERS THEN NULL`.
3. **Seguridad** — binds, sin concatenación dinámica (ver `references/security.md`).
4. **Rendimiento** — SARGable, bulk con `LIMIT`, sin N+1 (ver `references/performance.md`).
5. **Legibilidad** — convenciones de `stack-tecnico.md` y `references/naming.md`.

## Pasos de ejecución

1. Confirmar que el cambio está acotado al `R-nnn` activo.
2. Escribir SQL/PL/SQL mínimo para el test (no anticipar R-nnn futuros).
3. Aplicar reglas de esta skill y anti-patrones (abajo).
4. Autocontrol rápido con checklist (abajo) — profundizar en `references/` si hay duda.
5. Ejecutar `run-tests.md` + comando BD de `stack-tecnico.md` si existe (compile, utPLSQL, etc.).
6. En la salida al Orquestador, incluir secciones **Notas de rendimiento** y **Verificación**.

## Convenciones (por defecto si stack-tecnico no define otras)

| Objeto | Prefijo | Ejemplo |
|---|---|---|
| Procedure | `SP_` | `SP_CALCULAR_TOTAL` |
| Function | `SF_` | `SF_OBTENER_SALDO` |
| Package | `PKG_` | `PKG_PEDIDOS` |
| Vista | `VW_` | `VW_CLIENTES_ACTIVOS` |
| Trigger | `TR_` | `TR_PEDIDOS_AUD` |
| Secuencia | `SQ_` | `SQ_PEDIDO_ID` |

- Keywords SQL en MAYÚSCULAS.
- Esquema explícito: `ESQUEMA.OBJETO`.
- PL/SQL: `%TYPE` / `%ROWTYPE` donde reduzca acoplamiento.

## Anti-patrones prohibidos

| Anti-patrón | Regla ref. |
|---|---|
| `SELECT *` | `references/cursors.md` CUR-002 |
| SQL dinámico con concatenación | `references/security.md` SEC-001 |
| `WHEN OTHERS THEN NULL` | `references/exceptions.md` EXC-001 |
| DML fila a fila en LOOP sin FORALL | `references/performance.md` PERF-001 |
| `BULK COLLECT` sin LIMIT (volúmenes grandes) | PERF-002 |
| `DELETE`/`UPDATE` sin WHERE | `references/sql_logic.md` SQL-001 |
| `COMMIT` en trigger no autónomo | `references/structure.md` STR-015 |
| Función en columna filtrada sin alternativa | PERF-003 |

## Referencias detalladas

| Categoría | Fichero |
|---|---|
| Excepciones | `references/exceptions.md` |
| Cursores | `references/cursors.md` |
| Rendimiento / bulk | `references/performance.md` |
| Seguridad | `references/security.md` |
| Estructura | `references/structure.md` |
| Nomenclatura | `references/naming.md` |
| Calidad | `references/quality.md` |
| Lógica SQL | `references/sql_logic.md` |
| Tipos de datos | `references/datatypes.md` |

## Salida esperada (además de formato developer.md)

```markdown
## SQL/PL/SQL — R-{nnn}
| Fichero | Objeto | Cambio |
|---|---|---|

### Notas de rendimiento
- {columnas filtradas / índices sugeridos}
- {SARGability}

### Verificación
- [ ] Compilación OK
- [ ] Test R-nnn verde
- [ ] Sin anti-patrones BLOCKER en autocontrol
```

## Manejo de errores

| Situación | Acción |
|---|---|
| Test verde pero viola SEC-001 / EXC-001 | Corregir antes de reportar — no entregar código inseguro |
| Requiere nuevo objeto BD no en Spec | `escalate_scope.md` |
| 2-strikes en compile/SQL | Escalar al Orquestador |
| Convención conflicto stack vs skill | Prevalece `stack-tecnico.md` §3 |

## Ejemplo

> R-003: "Dado pedido existente, cuando se calcula total, entonces suma líneas con IVA."
> Developer implementa `SF_CALCULAR_TOTAL` con `SELECT` parametrizado, `EXCEPTION` con `RAISE`, sin `SELECT *`. Test utPLSQL pasa.

---

*Origen: adaptado de `oracle-plsql-rules` + referencias `plsql-reviewer` (T-sql). Revisión formal: `SKILL_REVIEW.md`.*
