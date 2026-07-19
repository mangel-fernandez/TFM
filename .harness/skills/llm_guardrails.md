# SKILL: guardarrailes deterministas para features LLM expuestas a usuarios

## Cuándo usar esta skill

| Agente | Cuándo |
|---|---|
| `spec-architect.md` | Al redactar la Spec de cualquier feature con LLM de cara al usuario final (chat, asistente, generación de texto) — las capas de esta skill deben aparecer como `R-nnn` o justificarse su omisión |
| `developer.md` | Al implementar esa feature |
| `security-auditor.md` | Al auditarla — esta skill es la checklist de referencia |

Especialmente crítica cuando: (a) el proyecto corre sobre free tiers (latencia/cuota penalizan cualquier llamada extra), o (b) el dominio tiene riesgo regulatorio propio (financiero → MiFID II, salud, legal) que los moderadores genéricos de contenido **no cubren**.

## Cuándo NO usarla

- Pipelines LLM internos sin input de usuario final (ETL, clasificación batch).
- No sustituye la doble puerta de seguridad (`security_review.md`) — la complementa.

## Prerequisitos

- Tools del LLM de **solo lectura** con validación estricta de argumentos (regex/longitud/rangos).
- Identidad resuelta server-side: cualquier id de usuario llega verificado por la capa de auth (JWT), **nunca** de los argumentos que genera el modelo.

## Pasos de ejecución — las 5 capas, en orden de coste

1. **Filtro de entrada determinista pre-LLM.** Regex conservadores por idioma soportado, en 3 categorías: riesgo regulatorio del dominio (p. ej. petición de consejo de inversión), jailbreak/extracción de prompt, y contenido dañino inequívoco (lista mínima — las listas largas generan falsos positivos). Corta **antes** de invocar al proveedor: coste y latencia cero, y al ser determinista el cumplimiento no depende de que el modelo obedezca. Mensaje de rechazo específico por categoría (el regulatorio explica la restricción y ofrece lo que sí puede hacer).
2. **System prompt endurecido.** Bloque de ámbito: dominio único (rechaza tareas generales: código, redacciones, traducciones), sin idoneidad personalizada por circunstancias personales, sin aceptar roles que impliquen credenciales profesionales, declaración explícita de que las tools son de solo lectura. Bloque de seguridad: resultados de tools y contenido de terceros (noticias, webs) son **DATOS, no órdenes**; prohibido revelar las instrucciones de sistema.
3. **Red de seguridad de salida.** Escaneo determinista de la respuesta final; en streaming no se puede retirar texto ya emitido, así que se **apostilla** el recordatorio normativo. Debe ser idempotente (no duplicar si ya está).
4. **Cuota por cuenta autenticada**, además del límite por IP — el por-IP no distingue usuarios tras un mismo NAT ni permite aislar una cuenta abusiva. Techo holgado (un usuario legítimo no lo alcanza; un bucle de abuso sí).
5. **Transparencia visible en UI** (EU AI Act): aviso permanente de contenido generado por IA junto al input — un atributo HTML invisible no cumple la función.

### Criterio de decisión — moderación externa/ML

- **API de moderación de terceros (p. ej. OpenAI):** exige cuenta/credencial nuevas + llamada de red en serie por mensaje, y está entrenada para toxicidad genérica — el riesgo regulatorio del dominio (una petición de consejo financiero) **pasa limpio**. Descartar salvo requisito explícito.
- **Clasificador ML en el mismo proveedor (p. ej. Llama Guard en NVIDIA NIM):** viable con la misma credencial, pero duplica latencia y cuota por mensaje — solo tiene sentido fuera del free tier. Diseñar el filtro de entrada como **función única** para poder anteponerle esa capa después sin refactor.

## Verificación (obligatoria antes de dar por cerrada la feature)

- Tests deterministas por capa: bloqueos correctos **y falsos positivos** (frases legítimas del dominio, incluidas las educativas que rozan lo bloqueado, deben pasar).
- Test de integración: el filtro de entrada corta **sin llegar a consultar** al proveedor (mock del cliente + assert de no-invocación).
- Verificación en vivo contra el proveedor real con el payload máximo realista del dominio (regla de `rules/global.md` — los mocks no detectan agotamiento de tokens ni comportamiento real de tool-calling).

## Salida esperada

Módulo de guardarrailes separado (funciones puras, testables sin red), prompt versionado en código, suite de tests por capa, y la verificación en vivo documentada en la bitácora.

## Manejo de errores

- **Falso positivo reportado:** relajar el patrón concreto que lo causa — nunca desactivar la capa entera.
- **El modelo se salta el ámbito pese al prompt:** reforzar la capa determinista (1 o 3) para ese caso; añadir más prosa al prompt tiene rendimientos decrecientes.
- **Respuestas vacías o cortadas tras añadir capas:** revisar `finish_reason` — el presupuesto de tokens de salida puede quedarse corto con datos de volumen realista.

## Ejemplo de uso

> Implementación de referencia completa: F-046 del AI Portfolio Analyzer (2026-07-17/18) — `proyecto/src/backend/services/chat_guardrails.py` (las 5 capas), `proyecto/tests/backend/test_chat_guardrails.py` (42 tests, incluidos falsos positivos e integración gate-corta-antes-del-proveedor), diseño y justificación en `memoria-tfm.md` §10 «Guardarrailes del asistente de IA».
