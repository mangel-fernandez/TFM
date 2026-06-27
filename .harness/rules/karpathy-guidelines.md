# Regla: Karpathy Guidelines — principios de codificación

> **Jerarquía:** `rules/corporate-policies.md` (Nivel 0) prevalece. Esta regla complementa `rules/global.md` y `rules/sdd_tdd_workflow.md` añadiendo guardas de comportamiento para reducir errores comunes en codificación LLM.
>
> **Tradeoff:** Estos principios sesgan hacia la precaución frente a la velocidad. Para tareas triviales, usa el juicio.

---

## 1. Think Before Coding

**No asumas. No escondas confusión. Expón trade-offs.**

Antes de implementar:
- Explicita tus suposiciones. Si no estás seguro, pregunta.
- Si existen múltiples interpretaciones, preséntalas — no elijas en silencio.
- Si existe un enfoque más simple, dilo. Rechaza cuando sea necesario.
- Si algo no está claro, detente. Nombra qué es confuso. Pregunta.

## 2. Simplicity First

**El código mínimo que resuelve el problema. Nada especulativo.**

- Sin features más allá de lo pedido.
- Sin abstracciones para código de un solo uso.
- Sin "flexibilidad" o "configurabilidad" que no se solicitó.
- Sin manejo de errores para escenarios imposibles.
- Si escribes 200 líneas y podrían ser 50, reescríbelas.

Pregúntate: "¿Un senior diría que esto está sobrecomplicado?" Si sí, simplifica.

## 3. Surgical Changes

**Toca solo lo necesario. Limpia solo tu propio desorden.**

Al editar código existente:
- No "mejores" código adyacente, comentarios o formato.
- No refactorices cosas que no están rotas.
- Respeta el estilo existente, incluso si lo harías diferente.
- Si detectas dead code no relacionado, menciónalo — no lo borres.

Cuando tus cambios creen huérfanos:
- Elimina imports/variables/funciones que TUS cambios dejaron sin usar.
- No elimines dead code preexistente a menos que se te pida.

La prueba: cada línea modificada debe rastrearse directamente a la petición del usuario.

## 4. Goal-Driven Execution

**Define criterios de éxito. Itera hasta verificar.**

Transforma tareas en metas verificables:
- "Añadir validación" → "Escribe tests para inputs inválidos, luego hazlos pasar"
- "Corregir bug" → "Escribe un test que lo reproduzca, luego hazlo pasar"
- "Refactorizar X" → "Asegura que los tests pasen antes y después"

Para tareas multi-paso, expón un plan breve:
```
1. [Paso] → verificar: [check]
2. [Paso] → verificar: [check]
```

Criterios de éxito fuertes te permiten iterar independientemente. Criterios débiles ("haz que funcione") requieren aclaración constante.

---

*Documento derivado de las observaciones de Andrej Karpathy sobre pitfalls de codificación LLM.*
