# Referencia: Cursores y SQL desde PL/SQL

## Reglas por severidad

### 🔴 Bloqueante

### [CUR-001] Cursor explícito sin CLOSE en todos los caminos de ejecución

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Si el cursor no se cierra en el bloque EXCEPTION, queda abierto provocando un resource leak. Oracle tiene un límite de cursores abiertos simultáneamente por sesión (parámetro `OPEN_CURSORS`). Acumular cursores sin cerrar acaba provocando `ORA-01000: maximum open cursors exceeded`.
- **Incorrecto:**
  ```sql
  OPEN c_pedidos;
  FETCH c_pedidos INTO v_rec;
  -- Si aquí lanza una excepción, el cursor queda abierto indefinidamente
  CLOSE c_pedidos;
  ```
- **Correcto:**
  ```sql
  BEGIN
    OPEN c_pedidos;
    FETCH c_pedidos INTO v_rec;
    CLOSE c_pedidos;
  EXCEPTION
    WHEN OTHERS THEN
      IF c_pedidos%ISOPEN THEN CLOSE c_pedidos; END IF;
      RAISE;
  END;
  ```

---

### 🟠 Crítico

### [CUR-002] SELECT * en código de producción

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** `SELECT *` rompe el código silenciosamente cuando se añade, elimina o reordena una columna en la tabla. El número de columnas en el INTO o en el TYPE deja de coincidir y produce `ORA-00913` o asignaciones incorrectas.
- **Incorrecto:**
  ```sql
  SELECT * INTO v_rec FROM clientes WHERE id = p_id;
  ```
- **Correcto:**
  ```sql
  SELECT id, nombre, email, fecha_alta
    INTO v_id, v_nombre, v_email, v_fecha
    FROM clientes
   WHERE id = p_id;
  ```

### [CUR-003] SQL dentro de un bucle PL/SQL (N+1 query problem)

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** Ejecutar una consulta SQL dentro de un bucle genera N context switches entre el motor PL/SQL y el motor SQL. Con volúmenes grandes el impacto en rendimiento es devastador. Ver también PERF-004.
- **Incorrecto:**
  ```sql
  FOR r IN (SELECT id FROM clientes) LOOP
    SELECT SUM(importe) INTO v_total
      FROM pedidos WHERE cliente_id = r.id;
  END LOOP;
  ```
- **Correcto:**
  ```sql
  FOR r IN (
    SELECT c.id, NVL(SUM(p.importe), 0) AS total
      FROM clientes c
      LEFT JOIN pedidos p ON p.cliente_id = c.id
     GROUP BY c.id
  ) LOOP
    -- procesar r.total
  END LOOP;
  ```

### [CUR-006] Colecciones iteradas con FOR clásico (riesgo VALUE_ERROR / ORA-01403)

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** Iterar una colección con `FOR i IN 1..coleccion.COUNT` falla si la colección está vacía (VALUE_ERROR) o si es sparse tras un DELETE (ORA-01403: no data found). Usar siempre FIRST/NEXT para recorrer colecciones.
- **Incorrecto:**
  ```sql
  FOR i IN 1 .. v_datos.COUNT LOOP
    DBMS_OUTPUT.PUT_LINE(v_datos(i));
  END LOOP;
  ```
- **Correcto:**
  ```sql
  DECLARE
    i PLS_INTEGER;
  BEGIN
    i := v_datos.FIRST;
    WHILE i IS NOT NULL LOOP
      DBMS_OUTPUT.PUT_LINE(v_datos(i));
      i := v_datos.NEXT(i);
    END LOOP;
  END;
  ```
- **Nota:** Esta regla aplica especialmente cuando la colección puede ser sparse (tras DELETE de elementos).

---

### 🟡 Mayor

### [CUR-004] Cursor explícito donde un cursor FOR loop es suficiente

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** El cursor FOR loop gestiona automáticamente OPEN, FETCH y CLOSE. Usar un cursor explícito con OPEN/FETCH/CLOSE manual añade complejidad y riesgo de resource leak innecesariamente.
- **Incorrecto:**
  ```sql
  DECLARE
    CURSOR c_clientes IS SELECT id, nombre FROM clientes WHERE activo = 1;
    v_rec c_clientes%ROWTYPE;
  BEGIN
    OPEN c_clientes;
    LOOP
      FETCH c_clientes INTO v_rec;
      EXIT WHEN c_clientes%NOTFOUND;
      -- procesar v_rec
    END LOOP;
    CLOSE c_clientes;
  END;
  ```
- **Correcto:**
  ```sql
  BEGIN
    FOR r IN (SELECT id, nombre FROM clientes WHERE activo = 1) LOOP
      -- procesar r
    END LOOP;
  END;
  ```

### [CUR-005] Ausencia de alias de tabla en JOINs

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Sin alias de tabla en queries multi-tabla, las referencias a columnas son ambiguas. Si dos tablas tienen una columna con el mismo nombre, Oracle puede resolver la ambigüedad de forma inesperada o lanzar `ORA-00918: column ambiguously defined`.
- **Incorrecto:**
  ```sql
  SELECT id, nombre, fecha_pedido
    FROM clientes JOIN pedidos ON cliente_id = id;
  ```
- **Correcto:**
  ```sql
  SELECT c.id, c.nombre, p.fecha_pedido
    FROM clientes c
    JOIN pedidos p ON p.cliente_id = c.id;
  ```

### [CUR-007] REF CURSOR débil cuando se puede usar fuertemente tipado

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Un REF CURSOR débil (SYS_REFCURSOR o sin tipo retornado) no permite al compilador verificar la compatibilidad de tipos. Usar REF CURSOR fuertemente tipado cuando el resultado es conocido en tiempo de compilación ofrece más seguridad y mejor documentación.
- **Incorrecto:**
  ```sql
  FUNCTION get_clientes RETURN SYS_REFCURSOR IS
    v_cur SYS_REFCURSOR;
  BEGIN
    OPEN v_cur FOR SELECT id, nombre FROM clientes;
    RETURN v_cur;
  END;
  ```
- **Correcto:**
  ```sql
  TYPE t_clientes_cur IS REF CURSOR RETURN clientes%ROWTYPE;

  FUNCTION get_clientes RETURN t_clientes_cur IS
    v_cur t_clientes_cur;
  BEGIN
    OPEN v_cur FOR SELECT id, nombre FROM clientes;
    RETURN v_cur;
  END;
  ```
- **Nota:** SYS_REFCURSOR es aceptable cuando el tipo de resultado varía dinámicamente.

### [CUR-008] cursor%NOTFOUND en vez de NOT cursor%FOUND

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** `cursor%NOTFOUND` devuelve NULL si el cursor nunca ha hecho FETCH (antes del primer FETCH). Usar `NOT cursor%FOUND` tiene el mismo problema. La diferencia es sutil pero `%NOTFOUND` puede provocar que EXIT WHEN no se ejecute tras el primer FETCH si devuelve NULL. El patrón correcto es comprobar `%NOTFOUND` solo después de un FETCH, o usar cursor FOR loop que gestiona esto automáticamente.
- **Incorrecto:**
  ```sql
  OPEN c_datos;
  LOOP
    FETCH c_datos INTO v_rec;
    EXIT WHEN c_datos%NOTFOUND;  -- puede ser NULL antes del primer fetch
    procesar(v_rec);
  END LOOP;
  ```
- **Correcto:**
  ```sql
  OPEN c_datos;
  FETCH c_datos INTO v_rec;
  WHILE c_datos%FOUND LOOP
    procesar(v_rec);
    FETCH c_datos INTO v_rec;
  END LOOP;
  CLOSE c_datos;
  ```

---

### 🔵 Menor

### [CUR-009] Parámetro de cursor sin modo IN explícito

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Los parámetros de cursor en PL/SQL son siempre IN (no pueden ser OUT ni IN OUT). Aunque el modo IN es el predeterminado, declararlo explícitamente mejora la legibilidad y documenta la intención.
- **Incorrecto:**
  ```sql
  CURSOR c_pedidos(p_estado VARCHAR2) IS
    SELECT * FROM pedidos WHERE estado = p_estado;
  ```
- **Correcto:**
  ```sql
  CURSOR c_pedidos(p_estado IN VARCHAR2) IS
    SELECT id, fecha, importe FROM pedidos WHERE estado = p_estado;
  ```

### [CUR-010] Nombre de cursor sin convención de nomenclatura

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Los cursores deben seguir la convención de prefijo `c_` para distinguirlos de variables ordinarias y de parámetros.
- **Incorrecto:**
  ```sql
  CURSOR pedidos IS SELECT id FROM pedidos;
  CURSOR cur_clientes IS SELECT id FROM clientes;
  ```
- **Correcto:**
  ```sql
  CURSOR c_pedidos IS SELECT id FROM pedidos;
  CURSOR c_clientes IS SELECT id FROM clientes;
  ```
