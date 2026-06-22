# Referencia: Calidad de Código PL/SQL

## Reglas por severidad

### 🟠 Crítico

### [CAL-001] DBMS_OUTPUT.PUT_LINE en código de producción

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** `DBMS_OUTPUT.PUT_LINE` es una herramienta de depuración, no de producción. En entornos productivos el buffer de salida normalmente no está habilitado (SET SERVEROUTPUT ON no se activa automáticamente). La información de diagnóstico debe ir a una tabla de log, no a la salida estándar.
- **Incorrecto:**
  ```sql
  BEGIN
    procesar_pedidos;
    DBMS_OUTPUT.PUT_LINE('Proceso completado: ' || v_contador || ' registros');
  END;
  ```
- **Correcto:**
  ```sql
  BEGIN
    procesar_pedidos;
    pkg_log.info('procesar_pedidos', 'Completado: ' || v_contador || ' registros');
  END;
  ```

### [CAL-002] Variable redeclarada en el mismo scope (PLS-00371)

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** PL/SQL no permite más de una declaración de la misma variable en un scope dado. Intentar referenciarla lanza `PLS-00371: at most one declaration for 'VAR' is permitted in this scope`.
- **Incorrecto:**
  ```sql
  DECLARE
    v_total VARCHAR2(42) := 'foo';
    v_total VARCHAR2(42) := 'bar';  -- PLS-00371 en tiempo de ejecución
  BEGIN
    DBMS_OUTPUT.PUT_LINE(v_total);
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_total   VARCHAR2(42) := 'foo';
    v_parcial VARCHAR2(42) := 'bar';
  BEGIN
    DBMS_OUTPUT.PUT_LINE(v_total);
  END;
  ```

### [CAL-003] Parámetros OUT no asignados antes del RETURN

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** Un parámetro OUT que no recibe valor antes de que el subprograma retorne queda con el valor NULL (o indefinido). El llamante asume que el parámetro tiene un valor significativo, lo que puede producir bugs silenciosos.
- **Incorrecto:**
  ```sql
  PROCEDURE get_datos(p_id IN NUMBER, po_nombre OUT VARCHAR2) IS
  BEGIN
    IF p_id > 0 THEN
      SELECT nombre INTO po_nombre FROM clientes WHERE id = p_id;
    END IF;
    -- si p_id <= 0, po_nombre queda NULL sin aviso
  END;
  ```
- **Correcto:**
  ```sql
  PROCEDURE get_datos(p_id IN NUMBER, po_nombre OUT VARCHAR2) IS
  BEGIN
    po_nombre := NULL;  -- valor por defecto explícito
    IF p_id > 0 THEN
      SELECT nombre INTO po_nombre FROM clientes WHERE id = p_id;
    END IF;
  END;
  ```

---

### 🟡 Mayor

### [CAL-004] Variables locales no usadas

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Una variable declarada pero nunca referenciada en el cuerpo del subprograma es código muerto. Confunde a quien lee el código (¿está incompleto? ¿era para algo?) y consume memoria innecesariamente.
- **Nota:** Activar `ALTER SESSION SET PLSQL_WARNINGS = 'ENABLE:ALL'` para detectarlas en compilación.

### [CAL-005] Asignación muerta — variable asignada pero nunca leída

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Una variable que recibe un valor pero ese valor nunca se lee (dead assignment) indica lógica incompleta o código refactorizado a medias. El valor calculado se descarta sin uso.
- **Incorrecto:**
  ```sql
  BEGIN
    v_resultado := calcular_total(p_id);  -- asignado aquí
    v_resultado := 0;  -- sobrescrito sin usar el valor anterior
    procesar(v_resultado);
  END;
  ```
- **Correcto:**
  ```sql
  BEGIN
    v_resultado := calcular_total(p_id);
    procesar(v_resultado);
  END;
  ```

### [CAL-006] Auto-asignación (x := x)

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** Asignar una variable a sí misma es siempre un error lógico. O bien la asignación es redundante y debe eliminarse, o bien se pretendía usar otra variable o expresión diferente.
- **Incorrecto:**
  ```sql
  v_total := v_total;  -- no hace nada

  UPDATE persona SET nombre = nombre;  -- no modifica nada
  ```
- **Correcto:**
  ```sql
  v_total := calcular_total(p_id);

  UPDATE persona SET nombre = UPPER(nombre);
  ```

### [CAL-007] Misma expresión en ambos lados de un operador

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** Una condición como `x = x` siempre es TRUE (excepto cuando x es NULL), y `x - x` siempre es 0. Estas expresiones indican un error de copy-paste o una simplificación incorrecta.
- **Incorrecto:**
  ```sql
  IF v_inicio = v_inicio THEN ...   -- siempre TRUE

  v_diferencia := v_total - v_total;  -- siempre 0
  ```
- **Correcto:**
  ```sql
  IF v_inicio = v_fin THEN ...

  v_diferencia := v_total - v_parcial;
  ```

### [CAL-008] Ramas de IF/CASE con implementación idéntica

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Cuando dos o más ramas de un IF/ELSIF o CASE tienen exactamente el mismo cuerpo (más de una línea), o bien las condiciones deberían combinarse, o bien hay un error de copy-paste donde una rama debería hacer algo diferente.
- **Incorrecto:**
  ```sql
  IF v_tipo = 'A' THEN
    v_orden := 0;
    v_col   := 'apellido';
  ELSIF v_tipo = 'B' THEN
    v_orden := 0;
    v_col   := 'apellido';  -- idéntico a la rama anterior
  ELSE
    v_orden := 1;
    v_col   := 'nombre';
  END IF;
  ```
- **Correcto:**
  ```sql
  IF v_tipo IN ('A', 'B') THEN
    v_orden := 0;
    v_col   := 'apellido';
  ELSE
    v_orden := 1;
    v_col   := 'nombre';
  END IF;
  ```

### [CAL-009] Condiciones duplicadas en IF/ELSIF

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** Repetir la misma condición en dos ramas de un IF/ELSIF significa que la segunda rama nunca se ejecuta (la primera la captura siempre). Indica un error lógico o copy-paste incorrecto.
- **Incorrecto:**
  ```sql
  IF v_estado = 'ACTIVO' THEN
    activar;
  ELSIF v_estado = 'ACTIVO' THEN  -- nunca se evalúa
    reactivar;
  END IF;
  ```
- **Correcto:**
  ```sql
  IF v_estado = 'ACTIVO' THEN
    activar;
  ELSIF v_estado = 'PENDIENTE' THEN
    reactivar;
  END IF;
  ```

### [CAL-010] Bucle que nunca itera más de una vez

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** Un bucle LOOP que contiene un EXIT incondicional (sin condición) siempre termina en la primera iteración. Es lógicamente equivalente a un bloque IF y debe refactorizarse como tal para claridad.
- **Incorrecto:**
  ```sql
  LOOP
    v_contador := v_contador + 1;
    DBMS_OUTPUT.PUT_LINE(v_contador);
    EXIT;  -- siempre sale, el LOOP es inútil
  END LOOP;
  ```
- **Correcto:**
  ```sql
  v_contador := v_contador + 1;
  DBMS_OUTPUT.PUT_LINE(v_contador);
  ```

### [CAL-011] Código inalcanzable (dead code)

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Código que nunca puede ejecutarse (tras un RETURN, RAISE, EXIT incondicional, o condición siempre FALSE) es confuso y puede indicar un error lógico. Debe eliminarse o la condición de control debe revisarse.
- **Incorrecto:**
  ```sql
  BEGIN
    RETURN v_resultado;
    v_log := 'procesado';  -- nunca se ejecuta
  END;
  ```

### [CAL-012] Procedure o función sin comentario de cabecera

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Los subprogramas públicos (en la spec del package o standalone) deben tener un comentario de cabecera que describa su propósito, parámetros y comportamiento. Sin documentación, el llamante debe leer la implementación para entender cómo usarlo.

### [CAL-013] Procedures sin parámetros (candidatos a función o dependientes de globales)

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Un procedure sin parámetros no puede reutilizarse con diferentes datos. Normalmente depende de variables globales del package o de estado de sesión, lo que hace el código frágil y difícil de testear. Refactorizar para aceptar los datos necesarios como parámetros.
- **Incorrecto:**
  ```sql
  PROCEDURE imprimir_nombre AS  -- depende de variable global g_nombre
  BEGIN
    DBMS_OUTPUT.PUT_LINE('Nombre: ' || g_nombre);
  END;
  ```
- **Correcto:**
  ```sql
  PROCEDURE imprimir_nombre(p_nombre IN VARCHAR2) AS
  BEGIN
    DBMS_OUTPUT.PUT_LINE('Nombre: ' || p_nombre);
  END;
  ```

### [CAL-014] Parámetros declarados pero no usados en el cuerpo

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Un parámetro que se declara pero nunca se referencia en el cuerpo del subprograma indica que la firma está desactualizada respecto a la implementación, o que se olvidó usar el parámetro en alguna parte de la lógica.

---

### 🔵 Menor

### [CAL-015] Inicialización explícita a NULL innecesaria

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** En PL/SQL, las variables se inicializan a NULL por defecto. Escribir `x VARCHAR2(10) := NULL` es redundante y añade ruido visual.
- **Incorrecto:**
  ```sql
  v_nombre VARCHAR2(100) := NULL;
  v_total  NUMBER        := NULL;
  ```
- **Correcto:**
  ```sql
  v_nombre VARCHAR2(100);
  v_total  NUMBER;
  ```

### [CAL-016] Comprobaciones booleanas invertidas innecesariamente

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Invertir el resultado de una comparación booleana es más complejo que usar el operador opuesto directamente.
- **Incorrecto:**
  ```sql
  IF NOT x <> y THEN ...   -- equivale a IF x = y, pero más confuso
  ```
- **Correcto:**
  ```sql
  IF x = y THEN ...
  ```

### [CAL-017] IF múltiple sobre la misma variable debería ser CASE

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Cuando una cadena IF/ELSIF compara la misma variable con tres o más valores distintos, un CASE es más legible y eficiente.
- **Incorrecto:**
  ```sql
  IF v_tipo = 'A' THEN
    resultado := 1;
  ELSIF v_tipo = 'B' THEN
    resultado := 2;
  ELSIF v_tipo = 'C' THEN
    resultado := 3;
  END IF;
  ```
- **Correcto:**
  ```sql
  resultado := CASE v_tipo
    WHEN 'A' THEN 1
    WHEN 'B' THEN 2
    WHEN 'C' THEN 3
    ELSE NULL
  END;
  ```
