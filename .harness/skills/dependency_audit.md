# SKILL: auditoría de dependencias nuevas

## Cuándo usar esta skill

La aplica el **Orquestador** o `tech-analyst.md` cuando:

- Una feature LARGE requiere **dependencia nueva** no documentada en `stack-tecnico.md`
- `developer.md` o `escalate_scope.md` escala por dependencia no aprobada
- GATE 0 o mini-GATE 0 tras cambio de stack

Complementa `corporate-policies.md` §2.3.

## Prerequisitos

- Propuesta de dependencia (nombre, versión, propósito)
- `proyecto/stack-tecnico.md` y `memory/decisions-log.md`

## Pasos de ejecución

1. Identificar dependencia y capa afectada (runtime, dev, BD, infra).
2. Verificar:
   - Versión estable recomendada
   - CVEs activos conocidos (consulta manual o herramienta del stack si existe en §2)
   - Licencia compatible con el proyecto
3. Documentar en informe (`progress/stack_analysis.md` o entrada para `stack-tecnico.md` §1 y §5).
4. Proponer actualización de `stack-tecnico.md` §1 (Stack) y §5 (Restricciones con el «por qué»).
5. **Mini-GATE 0:** humano aprueba antes de que `developer.md` añada la dependencia al proyecto.

## Salida esperada

Dependencia aprobada y reflejada en `stack-tecnico.md`, o rechazada con alternativa documentada en `pending-learnings.md`.

## Manejo de errores

- **CVE crítico sin parche:** no aprobar; proponer alternativa o mitigación explícita al humano.
- **Licencia incompatible:** rechazar e informar al Orquestador.

## Cuándo NO usar

- Dependencia ya listada en `stack-tecnico.md` §1 con versión acordada
- Actualización de patch dentro de la misma major ya aprobada (documentar en bitácora si cambia comando §2)
