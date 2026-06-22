# SKILL: verificar trazabilidad R-nnn

## Cuándo usar esta skill

La aplica exclusivamente el **Orquestador** inmediatamente antes de GATE 2 (paso 15 de `feature-dev.md`).

Bloquea GATE 2 si algún ítem del checklist falla. **No delegar** en `qa-engineer.md` — el Orquestador consolida el resultado.

## Prerequisitos

- Spec aprobada en `proyecto/docs/`.
- Tests en `proyecto/tests/` y suite en verde.

## Pasos de ejecución

1. Extraer todos los `R-nnn` de la Spec.
2. Por cada `R-nnn`, buscar test en `proyecto/tests/` cuyo nombre contenga ese ID.
3. Verificar al menos un assert por cada "Entonces" del escenario (revisión estática o ejecutando test con cobertura de asserts).
4. Detectar tests huérfanos (sin `R-nnn` en Spec) y `R-nnn` sin test.
5. Ejecutar `run-tests.md` — suite completa en verde.
6. Ejecutar `security_scan.md` — re-ejecutar `proyecto/infra/verify_security.py` (Tanda B); confirmar que Orquestador ya fijó `security_applies` en paso 13.
7. Ejecutar `project_ops.md` (verify completo + `proyecto/CHECKPOINTS.md` **C1–C6**).
8. Registrar resultado del checklist en el mensaje de GATE 2 y en `progress/review_<name>.md` si aplica.

## Salida esperada

Checklist completado (pass/fail por ítem). Si fail → enrutar a `qa-engineer` o `spec-architect` según causa.

## Manejo de errores

- **R-nnn sin test:** bloquear GATE 2, invocar `qa-engineer.md`.
- **Test sin R-nnn en Spec:** bloquear o pedir actualización de Spec al humano.
- **Suite en rojo:** bloquear GATE 2, invocar `developer.md`.
