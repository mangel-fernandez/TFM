# SKILL: ciclo Loop Engineering (detectar → diagnosticar → corregir → verificar)

## Cuándo usar esta skill

Se activa cuando:
- Un test falla y hay que iterar hasta que pase.
- Se acaba de hacer un cambio y hay que verificar que la suite sigue en verde.
- El Orquestador inicia un ciclo correctivo en el pipeline.
- Cualquier subagente necesita ejecutar una corrección con verificación obligatoria.

No se usa para cambios que no afectan lógica (documentación, comentarios, archivos de configuración del harness).

## Modos de operación

| Modo | Quién lo usa | Qué se corrige |
|---|---|---|
| `fix-code` | `developer.md` | Código en `src/` para que el test pase a verde |
| `fix-test` | `qa-engineer.md` | Test en `tests/` para que falle por la razón correcta |
| `verify` | `code-auditor.md`, uso general | Solo verificar que la suite sigue en verde sin corregir nada |

## Prerequisitos

- El comando de test del proyecto está identificado en `proyecto/stack-tecnico.md`.
- El proyecto tiene al menos un test ejecutable.

## Pasos de ejecución

### Fase 1: DETECTAR
1. Ejecuta el comando de tests según `stack-tecnico.md` (sección 2).
2. Captura el output completo: qué tests fallan, mensaje de error, traza, línea.
3. Reporta el estado actual: cuántos tests pasan, cuántos fallan.
4. Si el error raíz no cambió tras el ciclo, **reporta al Orquestador** para que actualice `strikes_count` en `workspace_state.md` (solo el Orquestador escribe harness; ver `rules/loop_engineering.md`).

### Fase 2: DIAGNOSTICAR
1. Analiza la causa raíz del primer fallo (o del fallo asignado):
   - Error de sintaxis/import → error de entorno o de escritura.
   - Función/clase no encontrada → ausencia de implementación.
   - AssertionError → lógica incorrecta o incompleta.
   - Timeout/infinito → posible bucle o condición mal planteada.
2. **Modo `fix-test`:** si el test falla por error de sintaxis/import en el propio test, el problema está en el test. Si falla por una aserción que no refleja la Spec, escala al Orquestador.
3. **Modo `fix-code`:** si el fallo es por un test mal planteado (no por el código), escala al Orquestador. No modifiques el test.
4. **Modo `verify`:** no diagnostiques — solo verifica el resultado.

### Fase 3: CORREGIR
1. **Modo `fix-code`:** aplica la corrección mínima en `proyecto/src/` que aborda la causa raíz.
2. **Modo `fix-test`:** aplica la corrección mínima en `proyecto/tests/` (sintaxis, estructura del test).
3. **Modo `verify`:** salta este paso (no se corrige nada).
4. Un solo cambio por iteración. No mezcles correcciones.

### Fase 4: VERIFICAR
1. Re-ejecuta el comando de tests.
2. ¿Suite completamente en verde?
   - **Modo `fix-code`:** Sí → Loop cerrado, verde conseguido.
   - **Modo `fix-test`:** Sí → el test debería estar en rojo por ausencia de lógica. Si está en verde, el test no funciona. Diagnostica de nuevo.
   - **Modo `verify`:** Sí → confirmación de que todo sigue correcto.
3. Si el mismo test falla con el mismo error tras la corrección, no reintentes automáticamente — escala.

## Salida esperada

- Suite en verde (o rojo válido en modo `fix-test`) o bloqueo escalado al humano.
- Número de iteraciones del loop.
- Resumen de cada corrección aplicada por iteración.

## Captura de aprendizaje

Después de cada ciclo completo del loop (especialmente cuando el humano interviene o cuando se escala por 2-strikes):

1. Identifica si hay algún aprendizaje que capturar (por qué falló, qué pista dio el humano, qué patrón se repite).
2. Si el humano intervino directamente, captura su feedback siguiendo `rules/learning_feedback.md`.
3. Si el loop se cerró sin intervención humana, no es necesario capturar nada.

## Manejo de errores

- **El comando de test no se encuentra:** detente, no improvises. El framework de testing debe estar en `stack-tecnico.md`.
- **Error de entorno (dependencia faltante, variable de entorno):** repórtalo como bloqueante, distinto de un fallo de test real.
- **Dos iteraciones sin progreso en el mismo error raíz:** aplica regla de 2-strikes (`strikes_count` >= 2). Detén el loop, escala al humano.
- **Tests que cuelgan o tardan excesivamente:** repórtalo, no esperes indefinidamente.

## Ejemplo de uso (modo `fix-code`)

> `developer.md` implementa código para un test. El test falla con `AssertionError: expected 5, got 3`.
> 1. DETECTAR: Ejecuta `pytest tests/test_carrito.py` → 1 failed, error en línea 12.
> 2. DIAGNOSTICAR: El método `calcular_total` no suma correctamente los items.
> 3. CORREGIR: Ajusta la lógica de suma en `src/carrito.py`.
> 4. VERIFICAR: Ejecuta `pytest` → 1 passed. Loop cerrado en 1 iteración.

## Ejemplo de uso (modo `fix-test`)

> `qa-engineer.md` escribe un test para la Spec R-001. El test falla con `SyntaxError: invalid syntax`.
> 1. DETECTAR: Ejecuta `pytest tests/` → 1 failed, SyntaxError en línea 5 del test.
> 2. DIAGNOSTICAR: Error de sintaxis en el test — falta un paréntesis.
> 3. CORREGIR: Corrige la sintaxis en el archivo de test.
> 4. VERIFICAR: Ejecuta `pytest` → 1 failed, `AttributeError: Carrito has no attribute 'añadir_producto'` — rojo válido. Loop cerrado.
