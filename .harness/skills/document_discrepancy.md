# SKILL: documentar discrepancia con el humano

## Cuándo usar esta skill

La aplica el **Orquestador** cuando:

- Discrepa técnicamente con una decisión del humano en un **Gate**
- El humano pide saltar Spec, test rojo o un Gate en feature LARGE
- Tras argumentar, el humano insiste en una dirección distinta a la recomendada

**Objetivo:** trazabilidad sin bloquear el pipeline SDD+TDD cuando la política lo permite.

## Prerequisitos

- Posición del Orquestador fundamentada (Spec, `stack-tecnico.md`, `corporate-policies.md`)
- Feedback explícito del humano

## Protocolo (orden fijo)

1. **Exponer** posición con argumentos técnicos concretos (referencia a `R-nnn`, Gate o regla)
2. **Escuchar** y evaluar argumentos nuevos del humano
3. **Actualizar** posición si el humano aporta información válida
4. **Proponer** alternativas que cumplan objetivo + pipeline si persiste discrepancia
5. **Resolver:**
   - Si viola `corporate-policies.md` §1 (SDD+TDD): **no acatar** — explicar y ofrecer ruta legal (Spec, Gate, clasificación SMALL)
   - Si no viola políticas pero discrepas: **acatar** y **documentar**

## Pasos de documentación

1. Entrada inmediata en `pending-learnings.md` usando `templates/memory/MEMORY_ENTRY.md.template`:
   - Origen: discrepancia GATE X / aclaración
   - Posición Orquestador vs decisión humana
   - Impacto en pipeline (¿afecta R-nnn? ¿requiere revisión de Spec?)
2. Proponer promoción a `decisions-log.md` con formato:

```markdown
### [FECHA] Discrepancia — [título corto]
**Estado:** Activa
**Contexto:** [Gate / fase / R-nnn]
**Posición Orquestador:** [...]
**Decisión humana:** [...]
**Decisión final:** acatada | rechazada (política)
**Impacto en SDD+TDD:** [ninguno | nueva Spec | reclasificar SMALL | ...]
**Revisión:** si el comportamiento en producción contradice la expectativa
```

## Salida esperada

Discrepancia registrada. Pipeline continúa solo por ruta válida SDD+TDD.

## Manejo de errores

- **Humano pide "implementar ya" en LARGE sin Spec:** invocar `corporate-policies.md` §1 — ofrecer fast-path SMALL solo si califica `classify_task.md`
