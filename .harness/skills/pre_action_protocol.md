# SKILL: protocolo de 4 fases antes de actuar

## Cuándo usar esta skill

Refuerza el control humano **sin sustituir** el pipeline SDD+TDD.

| Agente | Cuándo | STOP obligatorio |
|---|---|---|
| **Orquestador** | Antes de iniciar feature LARGE (tras `classify_task`) | Sí — presentar plan y esperar confirmación |
| **Orquestador** | Antes de re-entrar al pipeline tras rechazo de Gate | Sí — plan de retrabajo con fase destino |
| **developer.md** | Solo si `escalate_scope.md` detecta riesgo significativo | Sí — escalar antes de codificar |
| **Subagentes SDD+TDD** | No aplican STOP propio — el Orquestador ya pasó por Gates | — |

**No usar** para micro-ajustes dentro de un `R-nnn` ya aprobado y asignado (ahí manda `implement_to_pass.md` + `loop_cycle.md`).

## Prerequisitos

- `classify_task.md` ejecutado (SMALL / LARGE)
- Si LARGE: `stack-tecnico.md` completo o plan de invocar `tech-analyst.md`

## Pasos de ejecución

### Fase 1 — Diagnóstico (sin ejecutar)

Leer solo lo necesario:

- `workspace_state.md`, `proyecto/context.md`, `proyecto/features.json`
- `proyecto/progress/current.md` si existe sesión previa
- Si LARGE: estado de Gates, `spec_file`, `rnn_completed`, `rnn_active`
- Bloqueos en `pending-learnings.md` relevantes

Responder internamente: ¿en qué fase del pipeline estamos? ¿Qué artefacto falta?

### Fase 2 — Hipótesis

- Qué hay que hacer y **por qué encaja en SDD+TDD** (Spec → rojo → verde → refactor)
- Nivel de confianza en la interpretación del humano
- Si LARGE: ¿requiere nuevo `R-nnn`, nuevo Gate, o continuar ciclo actual?

### Fase 3 — Plan detallado

Incluir siempre:

1. Clasificación SMALL / LARGE
2. Subagente(s) a invocar en orden
3. Gates que se alcanzarán
4. Para LARGE: lista de `R-nnn` previstos o "a definir en Spec"
5. Skills que aplicará cada fase

### Fase 4 — STOP

Persistir plan con `templates/proyecto/pre-action-plan.md.template` → `proyecto/progress/pre_action_{name}.md` antes del STOP.

- **Orquestador:** presentar plan al humano. Esperar confirmación explícita antes de invocar subagentes o escribir en `proyecto/`.
- **developer:** documentar riesgo y escalar al Orquestador — no escribir en `src/` hasta resolución.

## Salida esperada

```
## Protocolo pre-acción
- Clasificación: SMALL | LARGE
- Fase pipeline: [Pre-Fase 0 | Fase A | Fase B — R-nnn | ...]
- Plan: [pasos numerados]
- Gates previstos: [0 | 1 | 1.5 | 2]
- Confirmación humana: pendiente | recibida
```

## Relación con el pipeline

Este protocolo **precede** la ejecución de `feature-dev.md`. Una vez confirmado el plan en LARGE, el pipeline SDD+TDD es la fuente de verdad del orden de trabajo.

## Manejo de errores

- **Petición que salta Spec en LARGE:** reclasificar o rechazar según `corporate-policies.md` §1
- **Confirmación ambigua:** tratar como no confirmada
