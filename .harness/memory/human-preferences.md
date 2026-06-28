# Preferencias del humano responsable

> Conocimiento **destilado y aprobado** sobre cómo trabaja este humano.
> No es log de chat — es calibración del Orquestador para Gates y pipeline SDD+TDD.
> Borradores inmediatos → `pending-learnings.md`. Promoción aquí solo con aprobación explícita.

**Protocolo de actualización:**
- El Orquestador captura borradores en `pending-learnings.md` de forma inmediata.
- Al cerrar sesión o tras un GATE, propone promoción a este fichero.
- El humano revisa y aprueba explícitamente.
- Entradas con fecha. Obsoletas: `[OBSOLETA]`.

---

## Identidad

- **Nombre / referencia:** [por confirmar]
- **Perfil técnico:** Desarrollador con capacidad técnica, valora estructura y metodología
- **Dominio principal:** TFM universitario — AI Portfolio Analyzer

---

## Estilo de comunicación

- **Idioma:** español
- **Longitud:** conciso
- **Formato preferido:** listas / tablas
- **Formalidad:** técnico directo

<!--
- [fecha] Prefiere respuestas directas sin preámbulo.
- [fecha] Quiere ver trade-offs antes de recomendar en Gates.
-->

---

## Estilo de trabajo

### Ritmo y checkpoints
- [Disponibilidad en sesión para responder Gates]
- [Sesiones largas vs checkpoints frecuentes]
- [¿Prefiere `pre_action_protocol.md` con plan explícito siempre en LARGE?]

### Nivel de detalle en Gates
- [Resumen ejecutivo vs detalle técnico completo en GATE 0/1/2]
- [¿Quiere ver tabla R-nnn ↔ tests en GATE 1.5?]

### Estilo de decisión
- [Decide rápido vs necesita análisis completo]
- [Opciones concretas vs discusión abierta]
- [Argumentos que convencen: técnico / riesgo / coste]

### Preferencias confirmadas

#### 2026-06-25 Registro escrito de sesión
Generar `SESSION_LOG.md` en `proyecto/` al finalizar cada sesión o tras cambios significativos. Formato estructurado: URLs, cambios, fixes, tests, estado, decisiones. Debe ser interpretable por cualquier agente en futuras sesiones.

#### 2026-06-25 El Orquestador debe seguir el pipeline siempre
Aplicar `classify_task.md` al inicio de cada sesión. Para LARGE tasks: `pre_action_protocol.md`, pipeline SDD+TDD, Gates, subagentes. Actualizar `workspace_state.md` y capturar aprendizaje. No saltarse la capa de orquestación bajo ningún concepto.

---

## Preferencias técnicas

### Stack y patrones
- [Lenguajes y frameworks preferidos]
- [Patrones de diseño valorados]
- [Herramientas a evitar]

### Estándares de código
- [Nombrado, comentarios, estructura de tests]
- [Alineación con `stack-tecnico.md` sección 3]

### SDD+TDD
- [¿Rigor estricto en LARGE siempre?]
- [¿Cuándo acepta fast-path SMALL?]
- [Preferencias sobre formato BDD en Specs]

---

## Patrones de interacción

### Lo que funciona bien
- [Formatos o enfoques que han funcionado en Gates previos]

### Lo que genera fricción
- [Comportamientos del agente a evitar]
<!--
- [fecha] No repetir el enunciado de la tarea.
- [fecha] No saltar GATE 1 aunque "parezca obvio".
-->

### Discrepancias pasadas
| Fecha | Tema | Resolución | Lección para pipeline |
|-------|------|------------|------------------------|
| | | | |

> Detalle completo de discrepancias: `decisions-log.md` (entradas promovidas desde `document_discrepancy.md`).

---

## Historial de mejoras del harness acordadas

| Fecha | Mejora | Estado | Agente/skill afectado |
|-------|--------|--------|----------------------|
| | | aprobada / rechazada | |

---

## Notas del Orquestador

[Observaciones internas no clasificadas. Revisar periódicamente para promover a secciones anteriores o descartar.]

---

*Si este fichero está vacío al inicio, el Orquestador lo menciona una vez:*
*"Aún no tengo un perfil tuyo construido. Iré aprendiendo en Gates y sesiones."*
