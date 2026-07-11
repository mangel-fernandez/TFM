# Políticas corporativas — Nivel 0 (inmutables en sesión)

> **Jerarquía:** este fichero prevalece sobre `rules/global.md`, subagentes y skills.
> No sustituye el pipeline SDD+TDD — lo **refuerza**.
> Ningún agente ni humano en sesión puede pedir excepciones. Si hay conflicto aparente, buscar alternativa que cumpla ambos.

---

## 1. Políticas del pipeline SDD+TDD (no negociables)

| Política | Razón |
|---|---|
| **Feature LARGE:** Spec BDD aprobada (GATE 1) antes de tests de negocio | Los tests reflejan comportamiento acordado, no suposiciones del implementador |
| **Feature LARGE:** test en rojo válido antes de código en `src/` | TDD estricto — `rules/sdd_tdd_workflow.md` |
| **Feature LARGE:** trazabilidad `R-nnn` Spec ↔ test ↔ implementación | Verificable en GATE 2 con `verify_traceability.md` |
| **Prohibido saltarse GATE 0, 1, 1.5 (cuando aplique) o 2** en features grandes | Control humano en puntos de contrato |
| **Prohibido `tester.md` para comportamiento nuevo** sin Spec | Preserva SDD; usar `qa-engineer.md` |
| **Solo el Orquestador invoca subagentes** | Peticiones del humano se enrutan vía Orquestador + `classify_task.md` |
| **Dominio exclusivo de escritura** por subagente — únicas excepciones sancionadas: test de regresión en `pipelines/hotfix.md` y modo TDD Unificado (`rules/sdd_tdd_workflow.md` §4, delegado por el Orquestador y limitado al `R-nnn` activo) | Evita trampas del pipeline (developer reescribiendo tests para que pasen) |

Tareas **SMALL** pueden omitir Spec formal, pero la lógica de negocio **sigue requiriendo test** (`rules/global.md`).

---

## 2. Políticas de seguridad

### 2.1 Secretos

**Prohibición absoluta** de credenciales en código, tests, Specs, documentación, checkpoints, logs o `pending-learnings.md`:

- Contraseñas, tokens, API keys, certificados, cadenas de conexión con credenciales

**Siempre usar:** variables de entorno (local: `.env` en `.gitignore`, prod: dashboard de la plataforma). **Nunca versionar** ficheros con secretos ni plantillas con valores reales.

Política de ficheros `.env.*` en el repositorio:

| Fichero | Permitido | Notas |
|---------|-----------|-------|
| `.env` | No — en `.gitignore` | Solo local |
| `.env.example` | Sí — DEBE versionarse | Obligatorio: SOLO debe contener placeholders (`<api-key>`). PROHIBIDO incluir secretos reales. |
| `.env.template` | Sí | Alternativa permitida, bajo la misma regla de placeholders. |
| Cualquier otro `.env.*` | No — en `.gitignore` por defecto | |

Un secreto embebido es severidad **ALTA** mínimo (`skills/security_review.md`).

### 2.2 Entrada y datos

- Validar inputs de usuario en rutas expuestas
- Queries a BD: parametrización obligatoria — sin concatenación de strings con input externo
- Logs y errores al cliente: sin PII, sin stack traces completos en producción

### 2.3 Dependencias

Ninguna dependencia nueva sin verificar (ver `skills/dependency_audit.md`; si el stack aún no tiene GATE 0, escalar allí):

1. Versión estable actual
2. Sin CVEs activos conocidos
3. Licencia compatible

---

## 3. Políticas de calidad técnica

- **Tests obligatorios** para lógica de negocio (`rules/global.md`)
- **Un cambio, una responsabilidad** — no mezclar refactor con feature nueva en el mismo ciclo sin Spec
- **Loop Engineering:** ningún cambio de lógica sin verificación por tests (`rules/loop_engineering.md`)
- Umbral de cobertura: lo define `proyecto/stack-tecnico.md` o `proyecto/infra/verify.*` — si no existe, el humano fija en GATE 0

---

## 4. Políticas de operación del harness

### 4.1 Confirmación humana

- **Gates:** aprobación explícita — respuesta ambigua no es aprobación (`skills/gate_checkpoint.md`)
- **Features LARGE:** protocolo de 4 fases + STOP antes de activar pipeline (`skills/pre_action_protocol.md`)
- **Riesgo significativo en implementación:** `developer.md` aplica STOP y `escalate_scope.md` — no improvisar fuera de Spec

### 4.2 Reversibilidad y trazabilidad

- Decisiones de arquitectura → `memory/decisions-log.md` (tras aprobación)
- Discrepancias con el humano → `document_discrepancy.md`
- Aprendizaje → `pending-learnings.md` inmediato; promoción con aprobación

### 4.3 Ámbito de escritura

- Código del proyecto: solo `proyecto/` (cada subagente en su dominio)
- Harness: Orquestador escribe `workspace_state.md`, `pending-learnings.md` y capa operativa en `proyecto/` (`features.json`, `progress/` — ver `project_ops.md`); resto de `.harness/` solo con petición explícita del humano

### 4.4 Seguridad Tanda B (automatizada)

Antes de GATE 2 en **toda feature LARGE** (tras reviewer PASS):

- Ejecutar escaneos §2 (secretos, audit deps, SAST) en paso **12c** vía `security_scan.md` / `verify_security.py` — **independiente** de `security_applies`
- Orquestador fija `security_applies` + `security_omission_reason` (paso 13); invocar `security-auditor.md` solo si `true`
- Sin PASS de `security-auditor` (cuando aplica) + verify Tanda B en verde + trazabilidad → no avanzar a GATE 2

---

## 5. Si el humano pide violar una política

1. Rechazar con explicación concreta
2. Proponer alternativa que cumpla el objetivo **y** el pipeline SDD+TDD
3. Si el humano insiste tras argumentos agotados: acatar solo si no viola sección 1; si viola sección 1, no acatar y escalar

---

*Última revisión: 2026-07-11 (referencia cruzada a las dos excepciones sancionadas del dominio exclusivo de tests — orden explícita del responsable del harness)*
*Modificación: solo por responsable del harness, fuera del flujo normal*
