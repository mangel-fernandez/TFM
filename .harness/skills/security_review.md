# SKILL: revisión de seguridad estructurada

## Cuándo usar esta skill

La aplica `security-auditor.md` antes de GATE 2 si el cambio toca auth, datos sensibles, pagos, infra o deploy solicitado por el humano (criterios en `feature-dev.md`).

**Solo reporta** — no corrige. El Orquestador enruta a `developer.md` según `feature-dev.md`.

**Complementa SDD+TDD:** la seguridad valida el código que ya pasó Spec → rojo → verde; no sustituye tests funcionales.

## Prerequisitos

- Veredicto funcional **PASS** de `reviewer.md` (`emit_verdict.md`)
- Suite en verde (`run-tests.md`)
- Spec aprobada disponible para contrastar requisitos de seguridad explícitos en escenarios
- `proyecto/stack-tecnico.md`, `.gitignore` (verificar que `.env` y `.env.*` están ignorados)

## Aislamiento del evaluador (objetividad)

Evaluar **solo:**

- Código en `proyecto/src/` e `infra/` de la feature
- Spec aprobada (requisitos de seguridad en escenarios)
- Salida de herramientas / checklist

**No leer:** informes de razonamiento del `developer.md`, borradores de implementación, chat previo. Evita sesgo de intención.

## Tabla de severidades (referencia objetiva)

| Severidad | Criterio | Bloquea GATE 2 |
|---|---|---|
| **CRÍTICA** | Explotable sin autenticación, RCE, exposición directa masiva de datos sensibles | Sí — FAIL inmediato |
| **ALTA** | Secreto embebido (cualquier entorno), escalada de privilegios, exposición indirecta de datos sensibles | Sí — FAIL |
| **MEDIA** | Explotable en condiciones poco probables, CVE sin exploit público, config insegura no directamente explotable | No — reportar al humano en GATE 2 |
| **BAJA** | Mala práctica sin vector conocido, dependencia desactualizada sin CVE activo | No — registrar en informe |

Un secreto embebido es **ALTA** mínimo (`corporate-policies.md` §2.1).

## Orden de análisis (Tanda B — automatizado + manual)

1. **Automatizado** (Orquestador ya ejecutó en paso **12c** vía `security_scan.md` / `verify_security.py` — **consolidar salida**, no re-ejecutar salvo sub-ciclo 13b):
   - Secretos (comando §2 o baseline grep)
   - Audit dependencias (si §2 no es `N/A`)
   - SAST (si §2 no es `N/A`)
2. **Manual** (`security-auditor.md` checklist): clasificación CRIT/ALTA/MEDIA/BAJA
3. Consolidar ambos en `progress/security_{name}.md` (plantilla incluye tabla «Escaneos Tanda B»)

Sin herramientas externas: `verify_security.py` ejecuta baseline de secretos; audit/SAST omitidos si `N/A` en stack §2.

## Pasos de ejecución

1. Confirmar PASS funcional previo.
2. Mapear `R-nnn` con implicaciones de seguridad en la Spec (auth, datos, input externo).
3. Ejecutar análisis en orden indicado.
4. Clasificar hallazgos con tabla de severidades — no calibrar por intuición.
5. Detectar **patrones sistémicos** (mismo fallo en varios ficheros) → reportar al Orquestador para `pending-learnings.md` (posible mejora de `developer.md` o reglas).
6. Documentar **nivel de confianza** del análisis (Alto / Medio / Bajo + motivo).
7. Emitir veredicto seguridad: **PASS** | **FAIL** (solo CRÍTICA/ALTA abiertas bloquean).

## Plantilla de salida

```markdown
---
feature_id: [id]
evaluator: security-auditor
verdict: PASS | FAIL
spec_file: proyecto/docs/...
---

## Resultados
- Secretos: LIMPIO | [N hallazgos]
- SAST / checklist: LIMPIO | [N hallazgos]
- Dependencias: LIMPIO | [N hallazgos]

## Bloqueantes (CRÍTICA / ALTA)
1. [Severidad] — [ubicación] — [vector] — [corrección exacta]

## No bloqueantes (MEDIA / BAJA)
1. [...]

## Patrones sistémicos
[Si aplica]

## Confianza del análisis: Alto | Medio | Bajo — [motivo]

## Acción pipeline
PASS → continuar a verify_traceability + GATE 2
FAIL → developer.md → re-ejecutar security_review obligatorio
```

Persistir con `templates/proyecto/report-security.md.template` → `proyecto/progress/security_{name}.md`.

## Manejo de errores

- **PASS funcional ausente:** no evaluar — devolver al Orquestador
- **Spec sin criterios de seguridad en feature sensible:** escalar al Orquestador → `spec-architect.md` amplía Spec → Re-GATE 1 (**no** 13b)
