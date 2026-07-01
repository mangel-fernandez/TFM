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
- Responde a Gates con "si"/confirmación escueta — no necesita contexto repetido
- Acepta sesiones largas con múltiples cambios sin checkpoints intermedios
- Prefiere `pre_action_protocol.md` con plan explícito siempre en LARGE

### Nivel de detalle en Gates
- Respuestas directas de una palabra ("si") — confirmación, no discusión
- No necesita tabla R-nnn ↔ tests en GATE 1.5

### Estilo de decisión
- Decide rápido con confirmación mínima
- Opciones concretas sin discusión abierta
- Confía en la arquitectura del harness — si el pipeline lo dicta, lo acepta

### Preferencias confirmadas

#### 2026-06-25 Registro escrito de sesión
Generar `SESSION_LOG.md` en `proyecto/` al finalizar cada sesión o tras cambios significativos. Formato estructurado: URLs, cambios, fixes, tests, estado, decisiones. Debe ser interpretable por cualquier agente en futuras sesiones.

#### 2026-06-25 El Orquestador debe seguir el pipeline siempre
Aplicar `classify_task.md` al inicio de cada sesión. Para LARGE tasks: `pre_action_protocol.md`, pipeline SDD+TDD, Gates, subagentes. Actualizar `workspace_state.md` y capturar aprendizaje. No saltarse la capa de orquestación bajo ningún concepto.

#### 2026-06-28 Correcciones en lote sin preguntar cada una
Cuando hay múltiples correcciones convergentes (gaps en harness, bugs de documentación), ejecutarlas todas y resumir al final. No preguntar una por una si el cambio es evidente y consistente con preferencias previas.

#### 2026-06-28 Español como idioma de trabajo
Toda la comunicación, documentación y nomenclatura del proyecto en español.

---

## Preferencias técnicas

### Stack y patrones
- Python (FastAPI) + TypeScript (Next.js) — stack actual del proyecto
- PostgreSQL/Supabase para persistencia
- SDD+TDD+Loop Engineering como paradigma operativo — no negociable en features LARGE
- Sin preferencias explícitas por herramientas concretas; confía en tech-analyst

### Estándares de código
- Sin preferencias explícitas registradas — seguir convenciones de `stack-tecnico.md` §3
- Tests alineados con Spec BDD (qa-engineer define formato)

### SDD+TDD
- Rigor estricto en LARGE siempre — no atajos
- Acepta SMALL solo para cambios triviales (1 fichero, sin comportamiento nuevo)
- Prefiere respetar dominios exclusivos de escritura (qa-engineer tests, developer src)

### Scope de features
#### 2026-06-30 TFM = aplicación real con valor, no prototipo académico
Ante la disyuntiva "incluir feature completa" vs. "diferir / mínimo viable académico", elegir siempre completa. El TFM se evalúa como aplicación real. Si una funcionalidad cierra valor para un usuario real (GDPR, accesibilidad, robustez, edge cases) → incluirla, no diferirla.

#### 2026-06-30 Lotes cohesivos sobre 1-a-1 estricto en Fase B
Cuando una feature LARGE tiene 5+ R-nnn que se pueden agrupar (mismo dominio, ficheros compartidos, dependencias mutuas), el Orquestador agrupa en lotes. La disciplina se preserva: qa-engineer escribe tests SEPARADOS por R-nnn y developer implementa por R-nnn. Solo cambia la granularidad de invocación. Reservar 1-a-1 estricto para R-nnn con riesgo de interferencia.

### Reglas operativas del Orquestador
#### 2026-06-30 Verificar artefactos cuando subagente falla con session limit
Cuando un subagente termina con "session limit reached", SIEMPRE verificar el estado real de los artefactos (file size, secciones esperadas, grep) antes de reintentar. El subagente puede haber completado el trabajo y fallado solo en el reporte.

#### 2026-07-01 Developer no debe hacer workarounds por URLs de test incorrectas
Cuando un test espera una API que difiere de la real, el developer debe STOP y escalar al Orquestador para que enrute a qa-engineer — NO acomodar el código a un test incorrecto. El Orquestador debe buscar "workaround" o "acomodación" en reportes del developer como banderas rojas.

#### 2026-07-01 Deuda preexistente emergente: flag sin mezclar
Cuando una feature arregla infra de testing y emergen tests pre-existentes rotos, el Orquestador los flag al humano como deuda separada — NO mezclarlos con la feature en curso.

---

## Patrones de interacción

### Lo que funciona bien
- Resumen estructurado al final de sesión con lista de cambios hechos
- Ejecutar correcciones en lote sin preguntar cada una
- Usar el pipeline system: classify → pre_action → subagentes → Gates

### Lo que genera fricción
- Preguntar cada decisión menor cuando hay un patrón establecido
- Repetir contexto o preámbulo antes de responder
- Saltarse GATE 1 aunque "parezca obvio" que la Spec es correcta

### Discrepancias pasadas
| Fecha | Tema | Resolución | Lección para pipeline |
|-------|------|------------|------------------------|
| | | | |

> Detalle completo de discrepancias: `decisions-log.md` (entradas promovidas desde `document_discrepancy.md`).

---

## Historial de mejoras del harness acordadas

| Fecha | Mejora | Estado | Agente/skill afectado |
|-------|--------|--------|----------------------|
| 2026-06-28 | Excepción hotfix en developer.md para escribir tests de regresión | aprobada | developer.md |
| 2026-06-28 | Separación explícita Fase A vs Fase B en database-reviewer.md con tabla de modos | aprobada | database-reviewer.md |
| 2026-06-28 | Edge case SMALL: test existente no representativo del bug | aprobada | orchestrator.md |
| 2026-06-28 | security_scan ejecutado solo por Orquestador (no security-auditor) | aprobada | security_scan.md, security-auditor.md |
| 2026-06-28 | Jerarquía templates/ corregida en agents.md | aprobada | agents.md |
| 2026-06-28 | stack-tecnico.md §4 actualizado con features reales; Tanda B justificado | aprobada | stack-tecnico.md |

---

## Notas del Orquestador

[Observaciones internas no clasificadas. Revisar periódicamente para promover a secciones anteriores o descartar.]

---

*Si este fichero está vacío al inicio, el Orquestador lo menciona una vez:*
*"Aún no tengo un perfil tuyo construido. Iré aprendiendo en Gates y sesiones."*
