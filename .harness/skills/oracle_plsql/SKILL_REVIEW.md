---
name: plsql-reviewer
description: >
  Revisión de calidad PL/SQL y Oracle SQL al estilo SonarQube. Usar en Fase B
  tras implementación con capa BD: code-auditor.md (refactor SQL) o reviewer.md
  (doble puerta). No sustituye tests — complementa emit_verdict y security_review.
harness:
  version: 2
  agents: [reviewer, code-auditor, database-reviewer]
  pipeline_phase: Fase-B
  mandatory: conditional
  when:
    - stack-tecnico.md indica Oracle / PL/SQL
    - La feature tocó ficheros .sql, .pks, .pkb, .prc, .fnc, .trg
  not_when:
    - Sin cambios SQL en el diff de la feature
  requires:
    skills: [minimal_refactor.md | code_review.md]
  complements_sdd_tdd: true
---

# Skill: revisión PL/SQL (code-auditor / reviewer)

Revisor experto de PL/SQL y Oracle SQL. Detecta problemas de **calidad, rendimiento, seguridad y mantenibilidad**, clasificados por severidad — análisis estático al estilo SonarQube.

**Solo reporta** en `reviewer.md`. **Puede corregir** estilo/refactor sin cambiar comportamiento en `code-auditor.md` (manteniendo verde).

## Cuándo usar

| Agente | Momento |
|---|---|
| `code-auditor.md` | Refactor de SQL/PL/SQL tras todos los R-nnn verdes |
| `reviewer.md` | Primera puerta — hallazgos BLOCKER/CRITICAL bloquean PASS |

**Aislamiento:** evaluar código + Spec; no leer razonamiento del developer.

## Flujo de trabajo

1. Leer fichero o fragmento completo.
2. Clasificar hallazgos por severidad (tabla abajo).
3. Producir informe en formato estándar.
4. Proponer corrección para BLOCKER y CRITICAL.
5. Profundizar en `references/{categoria}.md` si hace falta.

## Sistema de severidad

| Nivel | Criterio | Bloquea PASS (reviewer) |
|---|---|---|
| BLOCKER | Runtime, pérdida de datos, seguridad grave | Sí |
| CRITICAL | Comportamiento incorrecto probable, SQL injection | Sí |
| MAJOR | Deuda técnica significativa | Importante |
| MINOR | Estilo, nomenclatura | Sugerencia |
| INFO | Mejora cosmética | No |

## Categorías — resumen

Cargar `references/` para detalle con ejemplos incorrecto/correcto.

| # | Categoría | Referencia | Ejemplos BLOCKER |
|---|---|---|---|
| 1 | Excepciones | `exceptions.md` | EXC-001 `WHEN OTHERS THEN NULL` |
| 2 | Cursores | `cursors.md` | CUR-001 sin CLOSE |
| 3 | Rendimiento | `performance.md` | PERF-001 DML en LOOP |
| 4 | Seguridad | `security.md` | SEC-001 SQL injection |
| 5 | Estructura | `structure.md` | STR-012, STR-015 |
| 6 | Nomenclatura | `naming.md` | convenciones |
| 7 | Calidad | `quality.md` | CAL-001 DBMS_OUTPUT prod |
| 8 | Lógica SQL | `sql_logic.md` | SQL-001 sin WHERE |
| 9 | Tipos | `datatypes.md` | TIPO-001 VARCHAR2 sin tamaño |

## Formato de informe

```
# Revisión PL/SQL — [objeto / fichero] — feature [id]

## Resumen ejecutivo
[2-3 líneas]

## Hallazgos

### BLOCKER (N)
#### [Título]
- **Línea(s):** XX-YY
- **Regla:** EXC-001 — ...
- **Problema:** ...
- **Código / Corrección:** ...

### CRITICAL (N)
[mismo formato]

### MAJOR / MINOR / INFO
[compacto]

## Métricas
| BLOCKERs | CRITICALs | MAJORs | ... |

## Conclusión
[Prioridad de acción]

## Integración pipeline
- reviewer: BLOCKER/CRITICAL abierto → FAIL en emit_verdict
- code-auditor: corregir solo si suite sigue verde
```

## Reglas de uso

1. No inventar problemas inexistentes.
2. Priorizar BLOCKER y CRITICAL.
3. Incluir número de línea cuando sea posible.
4. Indicar qué no se puede analizar sin esquema/contexto.
5. Alinear con `security_review.md` — SEC-* bloquea GATE 2.

## Relación con otras skills

- **developer** usa `SKILL.md` (implement) al escribir.
- **reviewer** usa esta skill + `emit_verdict.md`.
- **security-auditor** usa `security_review.md` para vectores de explotación.

---

*Origen: `C:\IA\T-sql\.agents\skills\plsql-reviewer` — integrado al harness SDD+TDD.*
