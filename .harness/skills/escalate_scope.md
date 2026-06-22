# SKILL: detectar y escalar scope fuera de R-nnn

## Cuándo usar esta skill

La aplica **`developer.md`** (y el Orquestador en tareas SMALL) **antes** de escribir en `src/` o `infra/`.

Preserva SDD+TDD: el código solo satisface tests derivados de Spec aprobada. Si el scope real excede un `R-nnn`, hay que **volver a Spec**, no improvisar.

## Escalar obligatoriamente al Orquestador cuando

| Señal | Por qué rompe el flujo si no escalas |
|---|---|
| El cambio requiere **nuevo comportamiento** no cubierto por el `R-nnn` activo | Falta Spec y test rojo previo |
| Afecta **más de un módulo** o contrato público (API, esquema BD, interfaz) | Requiere Spec + posible `architect.md` |
| Necesitas **dependencia nueva** no en `stack-tecnico.md` | Mini-GATE 0 + `dependency_audit.md` (Tanda B) |
| La solución sacrifica seguridad, rendimiento o mantenibilidad | Decisión humana antes de código |
| El test asignado parece **incorrecto** respecto a lo que implica el error | Developer no toca tests — `emit_verdict.md` INDEFINIDO → qa-engineer / spec-architect |
| Cambio **irreversible** sin plan de rollback | `corporate-policies.md` §4 |

## No escalar (continuar con `implement_to_pass.md`)

- Implementación mínima dentro del `R-nnn` asignado
- Refactor local que no cambia comportamiento observable
- Fix que hace pasar el assert del test sin añadir features

## Pasos al escalar

1. **STOP** — no modificar `src/` ni `tests/`.
2. Documentar: `R-nnn` activo, qué se intentó, por qué excede scope.
3. Proponer ruta en pipeline:
   - ¿Nuevo escenario? → `spec-architect.md` → GATE 1 → nuevo ciclo rojo/verde
   - ¿Test mal traducido? → `qa-engineer.md` + posible INDEFINIDO
   - ¿Stack? → `tech-analyst.md` → GATE 0
4. Aplicar `capture_learning.md` si el humano aclara.
5. Esperar reasignación del Orquestador.

## Salida esperada

Copiar `templates/proyecto/escalate-scope.md.template` → `proyecto/progress/escalate_{name}.md`. Chat: `ESCALATE -> progress/escalate_{name}.md`.

## Relación con `pre_action_protocol.md`

Si el escalado implica feature nueva o cambio de Spec, el Orquestador ejecuta `pre_action_protocol.md` antes de reactivar el pipeline.
