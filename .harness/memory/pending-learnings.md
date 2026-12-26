# Aprendizajes pendientes de aprobación

> Borrador de aprendizaje capturado **en caliente**. El Orquestador escribe aquí inmediatamente tras feedback del humano (Gates, loops, aclaraciones).
> Las entradas se **promueven** a `human-preferences.md` o `decisions-log.md` solo tras aprobación explícita del humano.

**Protocolo:**
- Una entrada por evento.
- Formato estándar (ver `rules/learning_feedback.md`).
- Al aprobar: mover a fichero destino y marcar aquí como `[PROMOVIDO]`.
- Al rechazar: marcar como `[DESCARTADO]` con motivo.

---

## Entradas pendientes

### 2026-12-26 [candidato harness] Los tests deben ejercitar la rama de auth que usa producción, no solo la cómoda de fabricar

**Estado:** Pendiente
**Origen:** auto-detección (revisión de seguridad post-entrega)
**Contexto:** En este TFM, la rama ES256/JWKS de `core/auth.py` — la única que usa producción, porque Supabase firma con claves asimétricas — no tenía **ningún** test durante más de 5 meses: todos los tests fabricaban tokens HS256 (la rama legacy), porque un secreto compartido es trivial de generar y una clave EC no tanto. El proyecto hermano `ai-certificados-profesionalidad` sufrió **el mismo patrón** (2026-07-25): asumió HS256 en local porque todas sus verificaciones usaban tokens HS256 fabricados a mano, y no lo detectó hasta construir una pantalla con un token real.
**Criterio:** patrón repetido ≥2 veces en proyectos distintos → candidato a **regla**.
**Aprendizaje propuesto:** Si un componente de seguridad tiene varias ramas (p. ej. algoritmos de firma, proveedores de identidad), la suite debe cubrir explícitamente la rama que usa producción, generando las claves reales del tipo correcto en el test (una clave EC P-256 se genera en una línea con `cryptography`). Cubrir solo la rama más cómoda de fabricar da una falsa sensación de cobertura.
**Destino propuesto:** `rules/global.md` (sección Código) + checklist de `qa-engineer.md`.

### 2026-12-26 [candidato harness] Un proyecto cerrado sobre free tier se degrada en silencio: revisión de mantenimiento periódica

**Estado:** Pendiente
**Origen:** auto-detección (revisión de seguridad post-entrega)
**Contexto:** Cinco meses después del cierre, sin ningún cambio de código, el TFM tenía: un aviso **crítico** + 4 altos de Next.js en producción, una librería de auth abandonada con CVE sin corrección, y el proyecto Supabase **pausado** por inactividad del free tier — la demo no podía hacer login, justo con el proyecto en evaluación. Nada de esto lo detectaba ningún checkpoint del harness, porque todos se disparan al hacer cambios (Gates, cierre de sesión) y un proyecto cerrado no hace cambios.
**Criterio:** incidente real (demo caída sin saberlo) → candidato a **skill** (procedimiento replicable).
**Aprendizaje propuesto:** Skill de mantenimiento periódico para proyectos cerrados o en evaluación: (1) `npm audit --omit=dev` + `pip-audit` sobre el lock; (2) estado de los servicios free tier con pausa por inactividad (Supabase `INACTIVE`, Render dormido); (3) smoke del flujo crítico en producción (login real). Con una periodicidad explícita mientras el proyecto deba seguir vivo (p. ej. durante la evaluación) y, si se automatiza, programable como tarea recurrente.
**Destino propuesto:** `skills/` (skill nueva) + referencia en `project_ops.md` (cierre de proyecto).

### 2026-07-11 Agentes externos: mutaciones de features.json deben ser append, nunca overwrite

**Estado:** [PROMOVIDO] → decisions-log.md (aprobación humana 2026-07-17; GEMINI.md/CLAUDE.md actualizados con la regla explícita)
**Origen:** reconciliación post-F-045 (agente Gemini, commits vía humano)
**Contexto:** 5ª ocurrencia del patrón "sesión externa desincroniza el estado". Gemini intentó seguir el harness de buena fe (Spec, bitácora, GEMINI.md) pero al registrar F-045 **sobrescribió la entrada F-010** en `features.json` en vez de añadir una nueva, y usó un status inexistente (`awaiting_gate_3`). El check de status inválido de verify lo habría detectado — pero verify no se ejecutó en esa sesión.
**Aprendizaje:** (1) Los puntos de entrada de agentes (`CLAUDE.md`, `GEMINI.md`) deberían exigir ejecutar `infra/verify.ps1`/`verify.sh` antes de commitear — habría cazado el status inválido y la corrupción en el momento. (2) Considerar en verify un check de integridad adicional: ninguna feature `done` puede cambiar de description/name entre commits (detectaría overwrites). (3) Los gates válidos son 0, 1, 1.5 y 2 — nombrarlos explícitamente en los puntos de entrada.
**Destino propuesto:** decisions-log.md (+ posible mejora de GEMINI.md/CLAUDE.md con aprobación humana)

### 2026-07-11 Fuga de secretos en logs vía excepciones httpx (URLs con api_key)

**Estado:** [PROMOVIDO] → decisions-log.md (aprobación humana 2026-07-11)
**Origen:** hallazgo ALTA del pase security-auditor en F-043 (corregido en el propio pase)
**Contexto:** `macro_service` (FRED) lleva la api_key como query param; `raise_for_status()` de httpx genera excepciones cuyo mensaje incluye la **URL completa**. Un `logger.warning(..., exc_info=True)` en el handler habría volcado la key a los logs. Detectado antes de GATE 2; corregido logueando solo `type(e).__name__` + test de regresión con caplog.
**Aprendizaje:** Para cualquier proveedor cuya credencial viaje en la URL (query param), **nunca** loguear `exc_info`/`str(e)` de excepciones httpx en los handlers — loguear solo el tipo de excepción. Preferir credenciales en cabecera (como HF/NIM) cuando el proveedor lo permita; FRED no lo permite. Patrón a revisar en cada integración nueva (checklist mental del security pass).
**Destino propuesto:** decisions-log.md

### 2026-06-25 Orquestador omitió el pipeline harness

**Estado:** [PROMOVIDO] → human-preferences.md
**Origen:** aclaración (humano señaló que no se siguió la estructura harness)
**Contexto:** Sesión completa de frontend redesign + deploy + fixes. El Orquestador actuó como implementador directo sin clasificar tareas, sin Gates, sin subagentes, sin actualizar workspace_state/memory.
**Feedback:** "Porque en estas modificaciones no se aplica la estructura y flujo de harness"
**Aprendizaje:** El Orquestador debe aplicar `classify_task.md` al inicio de cada sesión. Para LARGE tasks: `pre_action_protocol.md`, pipeline SDD+TDD, Gates, subagentes. Siempre actualizar `workspace_state.md` y capturar aprendizaje en `pending-learnings.md`. No saltarse la capa de orquestación.
**Destino propuesto:** human-preferences.md

### 2026-06-25 Preferencia: el humano quiere registro escrito de sesión

**Estado:** [PROMOVIDO] → human-preferences.md
**Origen:** aclaración
**Contexto:** El humano pidió guardar un resumen de todos los cambios, tests y despliegues en la carpeta del proyecto.
**Feedback:** "Estas guardando resumen en carpeta proyecto de todos los test y modificaciones" / "Guarda en carpeta de proyecto y con formato que pueda interpretar cualquier agente"
**Aprendizaje:** Al finalizar cada sesión o tras cambios significativos, generar `SESSION_LOG.md` en `proyecto/` con formato estructurado. Incluir: URLs, cambios, fixes, tests, estado, decisiones.
**Destino propuesto:** human-preferences.md

### 2026-06-30 Audit retroactivo valida el pipeline harness

**Estado:** [PROMOVIDO] → decisions-log.md
**Origen:** GATE 2 / cierre F-011
**Contexto:** La refactorización v1.6 (6 fases, auth, BD, quant) se implementó sin harness. El humano pidió aplicar retroactivamente el pipeline. Se ejecutaron reviewer + security-auditor → FAIL (1 Crítico SQL injection, 3 Altos). Developer corrigió 19 hallazgos. Re-audit → PASS.
**Feedback:** El humano aprobó el flujo retroactivo y valoró la detección de issues reales (SEC-01 era un anti-patrón de SQL injection latente).
**Aprendizaje:** (1) El audit retroactivo es viable y detecta issues reales que se escapan sin pipeline. (2) Priorizar siempre el pipeline harness desde el inicio — la corrección post-hoc cuesta más ciclos. (3) La doble puerta (reviewer + security-auditor) es especialmente valiosa cuando hay auth, tokens, o datos de usuario.
**Destino propuesto:** decisions-log.md

### 2026-06-30 SQL dinámico con f-strings es anti-patrón incluso con Pydantic

**Estado:** [PROMOVIDO] → decisions-log.md
**Origen:** SEC-01 (security-auditor)
**Contexto:** `portfolio_crud_service.py` usaba `f"{k} = :{k}"` donde `k` venía de `model_dump()`. Pydantic rechaza campos extra, pero el patrón es una bomba de tiempo si alguien añade `extra="allow"`.
**Feedback:** Corregido con whitelist explícita de columnas.
**Aprendizaje:** Nunca interpolar nombres de columna SQL desde datos de usuario, ni siquiera cuando Pydantic filtra. Usar whitelists explícitas o SQLAlchemy ORM para updates parciales.
**Destino propuesto:** decisions-log.md

### 2026-06-30 TFM debe ser aplicación real con valor (no solo MVP académico)

**Estado:** [PROMOVIDO] → human-preferences.md §Scope de features
**Origen:** aclaración (pre-action F-012)
**Contexto:** El Orquestador propuso 3 decisiones de scope para F-012 (auth-frontend) ofreciendo en cada una la opción "diferir / mínimo" vs. "incluir / completo".
**Feedback:** "GDPR backend (R-010): incluirla, aunque es TFM solicitan aplicacion real y que aporte valor". Las 3 decisiones se cerraron a favor de la opción completa (R-010 incluida, ambos métodos de auth, onboarding de 3 pasos).
**Aprendizaje:** En este proyecto, ante la disyuntiva "incluir feature completa para valor real" vs. "diferir / mínimo viable académico", el humano elige siempre **completa**. El TFM se evalúa como aplicación real, no como prototipo. Aplicable a futuras decisiones de scope en cualquier feature: si una funcionalidad cierra valor para un usuario real (GDPR, accesibilidad, robustez, edge cases) → incluirla en la feature actual, no diferirla.
**Destino propuesto:** human-preferences.md

### 2026-06-30 Vulnerabilidades pre-existentes del stack base frontend (mini-GATE 0 F-012)

**Estado:** [PROMOVIDO] → decisions-log.md
**Origen:** mini-GATE 0 / npm install delta Supabase JS
**Contexto:** Al instalar `@supabase/supabase-js` y `@supabase/ssr` para F-012, `npm install` reportó 9 vulnerabilidades (1 crítica, 5 altas, 3 moderadas). Análisis: TODAS son pre-existentes del stack base — vienen de Next.js core (≤14.2.35 vulnerable a DoS, HTTP smuggling, etc.), Vitest (UI server RCE crítica), Vite (path traversal Windows), glob (command injection), postcss (XSS), esbuild (dev server CORS). Ninguna procede de `@supabase/*` (que añadió 10 paquetes limpios).
**Feedback:** Sin feedback humano todavía — flag preventivo para security-auditor en doble puerta de F-012, y candidato a feature F-013 (upgrade dependencias frontend a Next 15 + Vitest 3.x).
**Aprendizaje:** (1) Siempre ejecutar `npm audit` tras `npm install` en mini-GATE 0 y verificar si las nuevas vulnerabilidades vienen del delta o del stack base. (2) Documentar en stack-tecnico.md §5 que el proyecto arrastra deuda de seguridad de dependencias pre-F-012 (Next 14.2.35 vs 14.2.36+; vitest <1.6.1). (3) Para el security-auditor de F-012: hallazgos pre-existentes son "Importante" no "Bloqueante" (deuda heredada, no introducida por la feature actual).
**Destino propuesto:** decisions-log.md (decisión: aceptar deuda pre-existente en F-012, abrir F-013 para upgrade)

### 2026-06-30 Verificar artefactos persistidos cuando un subagente falla con "session limit reached"

**Estado:** [PROMOVIDO] → human-preferences.md §Reglas operativas del Orquestador
**Origen:** spec-architect segunda pasada F-012 (límite de sesión Anthropic golpeó al subagente)
**Contexto:** spec-architect (segunda pasada) integró Diseño frontend + Diseño BD + resolvió 3 ambigüedades y luego devolvió `result: "You've hit your session limit · resets 8:10pm"`. A primera vista parecía fallo total. Verificación con Bash confirmó que el trabajo SÍ se persistió (Spec creció 489→730 líneas, estructura R-011 nueva, secciones Diseño frontend/BD/Implicaciones de seguridad rellenadas). El límite golpeó al subagente al intentar responder, después de escribir los ficheros.
**Feedback:** Sin feedback humano todavía — flag operativo.
**Aprendizaje:** Cuando un subagente termina con error "session limit reached" o similar, el Orquestador NO debe asumir fallo total. SIEMPRE verificar el estado real de los artefactos (file size, secciones esperadas, `wc -l`, `grep` de secciones nuevas) antes de reintentar. El subagente puede haber completado la mayor parte del trabajo y solo haber fallado en el reporte final. Reintentar a ciegas duplica esfuerzo y consume cuota.
**Destino propuesto:** human-preferences.md (regla operativa del Orquestador)

### 2026-06-30 Preferencia: lotes cohesivos sobre 1-a-1 estricto en Fase B (cuando los R-nnn comparten ficheros y dependencias mutuas)

**Estado:** [PROMOVIDO] → human-preferences.md §Lotes cohesivos
**Origen:** aclaración (Fase B F-012, decisión humana)
**Contexto:** F-012 tiene 11 R-nnn. El Orquestador propuso 3 opciones para Fase B: A (1-a-1 estricto, 20 invocaciones), B (4 lotes cohesivos, 8 invocaciones), C (híbrida). El humano eligió B.
**Feedback:** "La opcion B" — lotes cohesivos.
**Aprendizaje:** Cuando una feature LARGE tiene 5+ R-nnn que se pueden agrupar en lotes cohesivos (mismo dominio, ficheros compartidos, dependencias mutuas), el Orquestador puede proponer agruparlos. La disciplina del harness se preserva: dentro de cada lote, qa-engineer escribe tests SEPARADOS por R-nnn (un test = un ID) y developer implementa el código mínimo de cada R-nnn. Solo cambia la granularidad de invocación de subagentes, no la trazabilidad ni la separación qa/dev. Aplicar esta regla por defecto en features con muchos R-nnn cohesivos para evitar fatiga de notificaciones; reservar 1-a-1 estricto para R-nnn con riesgo de interferencia o cambios cross-cutting.
**Destino propuesto:** human-preferences.md

### 2026-06-30 Deuda preexistente: tests no descubribles ocultan regresiones latentes

**Estado:** [PROMOVIDO] → human-preferences.md §Deuda preexistente emergente
**Origen:** R-001 verde F-012 (developer arregló vitest.config y emergió un fallo)
**Contexto:** Al arreglar `vitest.config.ts` en R-001 para que descubriese tests en `proyecto/tests/frontend/`, emergió un test fallando: `home.test.tsx` espera `getByText("AI Portfolio Analyzer")` pero `app/page.tsx` renderiza otros elementos. Test pertenece a F-005 (dashboard), nunca antes ejecutaba porque la config no lo encontraba. NO es una regresión de F-012, es deuda silenciosa que estaba escondida.
**Feedback:** Sin feedback humano todavía.
**Aprendizaje:** Cuando una feature arregla infra de testing (config, descubrimiento, runner), pueden emerger tests pre-existentes que llevaban tiempo en rojo silencioso. Tres reglas: (1) flag explícitamente al humano para que decida si abrir una feature de "fix preexisting tests" o aceptarlo como deuda; (2) NO mezclar fix de tests preexistentes con la feature en curso (cross-cutting, viola "un R-nnn a la vez"); (3) el harness debería incluir verificación periódica de "tests descubribles vs tests escritos" para detectar este tipo de bug en infra.
**Destino propuesto:** human-preferences.md (regla operativa: cómo tratar deuda silenciosa emergente)

### 2026-07-01 Developer no debe hacer workaround por URLs de test que no cuadran con backend real

**Estado:** [PROMOVIDO] → human-preferences.md §Reglas operativas del Orquestador
**Origen:** L4 F-012 auth-frontend
**Contexto:** qa-engineer L4 escribió tests con URLs `.includes("/api/user/me")` (sin `/v1`). El backend F-011 expone bajo `/api/v1/user/*`. En vez de reportar la discrepancia al Orquestador, el developer L4 introdujo `USER_API_BASE = API_BASE.replace(/\/v1$/, "")` para acomodar los tests. Resultado: 57/57 verdes pero integración real ROTA — el frontend llamará a URLs inexistentes en producción.
**Feedback:** Orquestador detectó el bug al inspeccionar el reporte del developer y decidió corregir antes de code-auditor.
**Aprendizaje:** (1) Cuando un test espera una API que no existe o difiere de la real, el developer debe STOP y reportar la discrepancia al Orquestador para que enrute a qa-engineer (fix del test) — NO acomodar el código a un test incorrecto. (2) El Orquestador debe validar reportes del developer buscando "workaround", "acomodación", "para satisfacer test" — son banderas rojas. (3) Los tests deben reflejar la realidad de la API, no una versión imaginada. (4) La disciplina "developer no toca tests" NO justifica adaptar código a tests rotos — la vía correcta es escalar.
**Destino propuesto:** human-preferences.md (regla operativa)

### 2026-07-04 Modelos openai/gpt-oss-* de NVIDIA NIM colgados; fallback verificado a meta/llama-3.3-70b-instruct

**Estado:** [DESCARTADO] — diagnóstico erróneo. El humano corrigió con el ejemplo oficial de NVIDIA («esto en prod estaba funcionando»): replicado con el SDK `openai` y timeout de 180 s, `gpt-oss-120b` SÍ responde con la clave guardada — tardó **126 s** en un prompt trivial (cola del free tier), no estaba caído. Los timeouts de 60–90 s de las pruebas eran demasiado cortos. `LLM_MODEL` revertido a `openai/gpt-oss-120b` en ambos `.env` (de paso quedan alineados: el backend tenía `20b`, el default del template, no el `120b` del decisions-log). **Aprendizaje real (ver entrada siguiente):** en NIM free tier, latencias de >2 min son normales bajo carga — diagnosticar "modelo caído" exige timeout ≥180 s, no 90 s; y una clave inválida siempre falla rápido (403), lo que sigue siendo la forma correcta de descartar problemas de clave.
**Origen:** aclaración (el humano puso `LLM_API_KEY` en `proyecto/.env` para activar el chat F-014)
**Contexto:** Al verificar la clave contra `integrate.api.nvidia.com`, los dos modelos `openai/gpt-oss-20b` y `openai/gpt-oss-120b` (default del decisions-log 2026-07-02) colgaban indefinidamente (>90 s, 0 bytes, streaming y no-streaming) mientras que una clave falsa devolvía 403 en 0,3 s y `meta/llama-3.1-8b-instruct` respondía 200 en 0,6 s — es decir: clave VÁLIDA, modelos gpt-oss caídos/saturados en NIM en ese momento. `meta/llama-3.3-70b-instruct` verificado con éxito incluyendo **tool use** (devolvió `tool_calls` correcto), que es el requisito del chat agentic.
**Feedback:** Pendiente de validación humana del cambio de modelo.
**Aprendizaje:** (1) `LLM_MODEL` cambiado a `meta/llama-3.3-70b-instruct` en ambos `.env` locales (la arquitectura F-014 lo permite sin tocar código). (2) Al diagnosticar NIM: una clave inválida falla rápido (403) — un cuelgue con clave válida indica problema del modelo/servicio, no de la clave. (3) Si gpt-oss vuelve a estar operativo, se puede revertir con la misma env var. (4) El backend local se arranca desde `src/backend/` → pydantic-settings lee `proyecto/src/backend/.env`, NO `proyecto/.env` — mantener ambos sincronizados o consolidar.
**Destino propuesto:** decisions-log.md (si el humano confirma quedarse con llama-3.3-70b) + actualizar `.env.template`

### 2026-07-04 NIM free tier: latencias >2 min bajo carga no son "modelo caído"; timeouts de diagnóstico ≥180 s

**Estado:** [PROMOVIDO] → decisions-log.md (2026-07-09, dentro de la orden humana de aplicar las mejoras del análisis; el humano ya había confirmado LLM operativa en Render)

<!-- Plantilla de entrada:

### [FECHA] Título descriptivo
**Estado:** Pendiente | Promovido | Descartado
**Origen:** GATE 0 / GATE 1 / GATE 2 / loop / aclaración
**Contexto:** Qué se estaba haciendo.
**Feedback:** Qué dijo o hizo el humano.
**Aprendizaje:** Qué implica para futuras iteraciones.
**Destino propuesto:** human-preferences.md | decisions-log.md | rules/ | skills/

-->
