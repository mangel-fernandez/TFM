# Análisis de Arquitectura del Harness (Post-Optimización)

A continuación, presento la revisión detallada de la estructura operativa actual del entorno, abarcando el flujo **SDD+TDD**, la interacción entre agentes y el **Loop Engineering**, ya reflejando las refactorizaciones de optimización de contexto implementadas.

---

## 1. Topología del Workspace y Bootstrap

El corazón de este entorno radica en la separación extrema de responsabilidades entre el "cerebro orquestador" y el "producto final":

* **`.harness/` (El Motor de Orquestación):** Contiene leyes inmutables, manifiestos de subagentes, pipelines y prompts. Ya no está sobrecargado de flujos visuales ni reglas repetitivas.
* **`proyecto/` (El Código / Workspace Activo):** Es la capa operativa y la *única* donde los agentes tienen permitido escribir código de negocio.
* **Punto de Entrada Seco (Principio DRY):** Independientemente de tu IDE (Cursor, Windsurf, Claude o Copilot), el agente inicial actúa como el **Orquestador** e hidratará su contexto desde una sola semilla: `.harness/ide-core-prompt.md`. Esto ha minimizado exponencialmente el consumo de tokens.

---

## 2. SDD + TDD y el Pipeline HITL (Human-In-The-Loop)

Para cualquier feature importante (LARGE route), el orquestador desencadena el proceso `pre_action_protocol.md` y delega en el pipeline formal basado en **SDD (Spec-Driven Development)** y defendido mediante **3 Gates Humanos**.

### 🧩 Fase A: Especificación (SDD)
1. **Selección/Confirmación de Stack (GATE 0):** El `tech-analyst` verifica y asienta el tech stack (`stack-tecnico.md`). El **humano aprueba (Gate 0)**.
2. **Creación de Spec:** El `spec-architect` toma el requerimiento y genera reglas BDD estrictas en formato `R-nnn` (Given/When/Then).
3. **Aprobación de Comportamiento (GATE 1):** El humano confirma la spec. Si hay indefiniciones, se bloquea aquí; el código *no se toca* sin spec aprobada.

### 🧪 Fase B: Unified TDD Block y Múltiples Puertas 
Esta es la fase que más optimizamos para ganar velocidad:
1. **Unified TDD:** En lugar de lanzar una costosa orquestación ping-pong entre un subagente `qa-engineer` (para pruebas en Rojo) y un `developer` (para pruebas en Verde), el Orquestador puede delegar el bloque iterativo completo en `developer.md` (modo `unified-tdd`, `rules/sdd_tdd_workflow.md` §4). Por cada `R-nnn` de la spec, el developer escribe el test, confirma el rojo válido, arregla la lógica hasta verde y pasa al siguiente `R-nnn` en una misma sesión. El Orquestador nunca escribe tests ni código; QA avanzado/E2E sigue siendo de `qa-engineer`.
2. **Refactor y Auditoría:** Todos los tests pasan de color verde al `code-auditor`, que asienta buenas prácticas.
3. **La Doble Puerta (Review + Security):** 
   - El código debe pasar por las comprobaciones funcionales de un `reviewer`.
   - Si aplica validación de ciberseguridad, un pipeline invoca a `verify_security.py` y aprueba por el `security-auditor`.
   Si alguna auditoría falla, rebota directamente (usando subciclos rápidos como el `12b` o el `13b`), asegurando que nada defectuoso llegue al Gate final.
4. **Implementación Final (GATE 2):** El humano comprueba la funcionalidad completa, el código limpio y tests estables. Si falla, el loop enruta la corrección a la fase apropiada (tests rotos, o spec mala).

---

## 3. Loop Engineering y Mitigación de Alucinaciones

La estructura implementa un patrón robusto para proteger la integridad operacional de la IA:

* **Regla "2-Strikes" (Sistema Anti-Loop):** Cuando cualquier test, agente o compilación fracasa por el **mismo error raíz** en dos intentos consecutivos (`strikes_count`), el Orquestador tiene prohibido alucinar soluciones de fuerza bruta. Congela el proceso e invoca al humano. 
* **Veredictos Categóricos (`emit_verdict`):** Si un subagente no está seguro (resultado `INDEFINIDO`), se aborta el salto a lógica y el orquestador retrocede a la Fase de Especificación para inyectar más certidumbre en las Docs.
* **Memoria Evolutiva:** Los problemas resueltos localmente o guías aportadas por el humano van a `pending-learnings.md`. Tras su validación, escalan hacia reglas base del orquestador (`human-preferences.md`, `decisions-log.md`). El entorno de agentes **aprende y mejora con cada sesión**.

## Conclusión

La arquitectura actual opera al nivel de un equipo de software "Enterprise". Es cautelosa (SDD), auditable (tests requeridos antes que la lógica), y escalable. Con las recientes optimizaciones, **hemos removido la rigidez burocrática en la fase TDD y podado al máximo los tokens inútiles de arranque**, dejando el harness balanceado excelentemente entre agilidad de ejecución y férreo control de calidad.
