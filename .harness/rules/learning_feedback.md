# Regla: Aprendizaje continuo desde feedback humano

## Principio

Cada interacción con el humano —especialmente en los Gates, en las correcciones de loop y en las aclaraciones durante la ejecución— genera aprendizaje. Este aprendizaje debe capturarse en el momento, no al final de la sesión, y debe retroalimentar el sistema para que la próxima iteración sea mejor.

El sistema de Harness Engineering no solo ejecuta un pipeline: **aprende mientras lo hace**.

---

## Ciclo de aprendizaje

```
[ACLARACIÓN O CORRECCIÓN DEL HUMANO]
                  │
                  ▼
        ┌─────────────────────┐
        │ CAPTURAR            │
        │ ¿Qué dijo el humano?│
        │ ¿Por qué?           │
        │ ¿Qué implicación    │
        │ tiene?              │
        └──────────┬──────────┘
                   │
                   ▼
        ┌─────────────────────┐
        │ CLASIFICAR          │
        │ ¿Es preferencia?    │
        │   → human-preferences│
        │ ¿Es decisión técnica?│
        │   → decisions-log    │
        │ ¿Es mejora de regla? │
        │   → rules/           │
        │ ¿Es mejora de skill? │
        │   → skills/           │
        └──────────┬──────────┘
                   │
                   ▼
        ┌─────────────────────┐
        │ INCORPORAR          │
        │ Actualizar el       │
        │ fichero destino     │
        │ con fecha y contexto│
        └──────────┬──────────┘
                   │
                   ▼
        ┌─────────────────────┐
        │ APLICAR             │
        │ La próxima vez que  │
        │ se ejecute esa fase, │
        │ skill o regla, el   │
        │ agente actúa según  │
        │ lo aprendido        │
        └─────────────────────┘
```

---

## Puntos de captura obligatoria

### En cada GATE humano

| GATE | Momento de captura | Qué capturar |
|---|---|---|
| GATE 0 — Stack | Humano rechaza o matiza el stack | Preferencia técnica, restricción no prevista, alternativa que no se consideró |
| GATE 1 — Spec | Humano rechaza o modifica la Spec | Cómo prefiere que se expresen los escenarios, qué casos límite añadió, qué estilo de redacción |
| GATE 1.5 — Plan de tests | Humano rechaza o matiza el mapeo test ↔ R-nnn | Convenciones de nombres de test, agrupación por módulo, prioridad de escenarios |
| GATE 2 — Implementación | Humano rechaza o sugiere cambios | Patrón de código preferido, decisión de diseño, nivel de cobertura esperado |

### En cada corrección del humano fuera de GATE

| Situación | Qué capturar |
|---|---|
| El humano corrige un test manualmente | Preferencia sobre cómo se escriben los tests |
| El humano pide refactor antes de tiempo | Preferencia sobre orden del pipeline |
| El humano aclara un requisito no escrito | Glosario de dominio, regla de proyecto |
| El humano dice "eso no me gusta" | Fricción → `human-preferences.md` sección Cosas que generan fricción |

### En cada ciclo de Loop Engineering

| Iteración del loop | Qué capturar |
|---|---|
| El humano interviene en el loop (2-strikes) | Por qué falló el agente, qué pudo haber hecho diferente |
| El humano da una pista para resolver el fallo | Heurística de diagnóstico → mejorar `loop_cycle.md` |
| El humano dice "esto ya lo vimos antes" | Patrón recurrente → registrar en `decisions-log.md` |

---

## Mecanismo de captura

Inmediatamente después de recibir feedback del humano, el agente (Orquestador o subagente) debe:

1. **Identificar el tipo** de feedback según la clasificación anterior.
2. **Redactar una entrada** con el siguiente formato:
   ```
   ### [FECHA] Título descriptivo
   **Origen:** GATE 0 / GATE 1 / GATE 2 / loop / aclaración
   **Contexto:** Qué se estaba haciendo cuando ocurrió.
   **Feedback:** Qué dijo o hizo el humano exactamente.
   **Aprendizaje:** Qué implica para futuras iteraciones.
   **Impacto:** human-preferences.md / decisions-log.md / rules/ / skills/
   ```
3. **Actualizar el fichero destino:**
   - **Borradores:** escribe inmediatamente en `memory/pending-learnings.md`.
   - **Ficheros aprobados:** `human-preferences.md` y `decisions-log.md` solo tras confirmación explícita del humano.
   - **Rules/skills:** proponer actualización al humano; no editar sin aprobación.
4. Si el aprendizaje afecta a una regla o skill, proponer la actualización al humano para aprobación.

---

## Reglas de oro

- **Captura en caliente en `pending-learnings.md`.** No almacenes el feedback mentalmente.
- **Una entrada por evento.** No agrupes feedbacks distintos en una misma entrada.
- **Contexto suficiente.** La entrada debe ser entendible meses después.
- **Promoción con aprobación.** `human-preferences.md` y `decisions-log.md` solo reciben entradas confirmadas por el humano.
- **Si hay duda sobre dónde clasificar, usa `pending-learnings.md` con destino propuesto `decisions-log.md`.**

---

## Integración con cada fichero del sistema

| Fichero | Cómo recibe aprendizaje |
|---|---|
| `memory/pending-learnings.md` | **Captura inmediata** de todo feedback del humano (borrador) |
| `memory/human-preferences.md` | Entradas **aprobadas** sobre estilo, fricciones, preferencias de flujo |
| `memory/decisions-log.md` | Entradas **aprobadas**: decisiones técnicas, alternativas, patrones recurrentes |
| `rules/global.md` | Cuando un feedback revela una constraint universal no documentada |
| `rules/sdd_tdd_workflow.md` | Cuando el humano matiza el orden o límites del pipeline |
| `rules/loop_engineering.md` | Cuando el humano da una heurística de diagnóstico |
| `rules/proyecto.md` | Reglas específicas del proyecto descubiertas durante el trabajo |
| `skills/loop_cycle.md` | Cuando el humano mejora el proceso de detectar/diagnosticar |
| `skills/derive_tests_from_spec.md` | Preferencias sobre cómo traducir escenarios a tests |
| `skills/implement_to_pass.md` | Preferencias sobre estilo de implementación mínima |
| Cualquier subagente `.md` | Cuando el humano ajusta el dominio, formato de salida o responsabilidad |
