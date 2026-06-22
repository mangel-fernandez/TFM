# Referencia: Rendimiento y Bulk Operations PL/SQL

## Reglas por severidad

### 🔴 Bloqueante

### [PERF-001] DML fila a fila dentro de un LOOP (Row-by-row = slow-by-slow)

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** El antipatrón de rendimiento más devastador en PL/SQL. Cada DML individual genera un context switch entre el motor PL/SQL y el motor SQL. Con 10.000 filas son 10.000 context switches. La solución es FORALL, que realiza todos los DML en un único context switch.
- **Incorrecto:**
  ```sql
  FOR i IN 1..v_ids.COUNT LOOP
    UPDATE pedidos SET estado = 'PROCESADO' WHERE id = v_ids(i);
  END LOOP;
  ```
- **Correcto:**
  ```sql
  FORALL i IN 1..v_ids.COUNT
    UPDATE pedidos SET estado = 'PROCESADO' WHERE id = v_ids(i);
  ```

### [PERF-002] BULK COLLECT sin cláusula LIMIT

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** `FETCH ... BULK COLLECT INTO` sin LIMIT carga todas las filas del cursor en memoria de golpe. Si la tabla tiene millones de filas, agota la PGA y provoca `ORA-04030: out of process memory`. Siempre usar LIMIT para procesar en lotes de tamaño controlado.
- **Incorrecto:**
  ```sql
  FETCH c_pedidos BULK COLLECT INTO v_lote;  -- carga TODO en memoria
  ```
- **Correcto:**
  ```sql
  OPEN c_pedidos;
  LOOP
    FETCH c_pedidos BULK COLLECT INTO v_lote LIMIT 1000;
    EXIT WHEN v_lote.COUNT = 0;
    FORALL i IN 1..v_lote.COUNT
      INSERT INTO pedidos_dest VALUES v_lote(i);
    COMMIT;
  END LOOP;
  CLOSE c_pedidos;
  ```

### [PERF-011] FORALL sin SAVE EXCEPTIONS en operaciones de carga masiva

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Sin `SAVE EXCEPTIONS`, el primer error en un FORALL aborta toda la operación y ninguna de las filas anteriores se procesa (o todas se revierten). En carga masiva donde algunos registros pueden ser inválidos, es necesario SAVE EXCEPTIONS para continuar procesando y registrar los errores individuales.
- **Incorrecto:**
  ```sql
  FORALL i IN 1..v_datos.COUNT
    INSERT INTO destino VALUES v_datos(i);
  -- un único registro inválido aborta toda la carga
  ```
- **Correcto:**
  ```sql
  BEGIN
    FORALL i IN 1..v_datos.COUNT SAVE EXCEPTIONS
      INSERT INTO destino VALUES v_datos(i);
  EXCEPTION
    WHEN ORA_EXCEPTIONS_THROWN THEN
      FOR i IN 1..SQL%BULK_EXCEPTIONS.COUNT LOOP
        log_error(SQL%BULK_EXCEPTIONS(i).ERROR_INDEX,
                  SQL%BULK_EXCEPTIONS(i).ERROR_CODE);
      END LOOP;
  END;
  ```

---

### 🟠 Crítico

### [PERF-003] Función en cláusula WHERE que impide uso de índice (SARGability)

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** Aplicar una función a una columna indexada en WHERE impide que Oracle use el índice sobre esa columna — el optimizador fuerza un full table scan. La condición debe reformularse para que la **columna quede sin transformar** y la función o el rango recaiga sobre el literal o el bind variable.
- **Incorrecto:**
  ```sql
  -- Función sobre columna — full scan aunque haya índice en fecha_pedido
  WHERE TRUNC(fecha_pedido) = :d

  WHERE TO_CHAR(fecha_pedido, 'YYYY') = '2024'

  WHERE UPPER(nombre) = 'GARCIA'
  ```
- **Correcto:**
  ```sql
  -- Rango equivalente: la columna queda limpia, Oracle usa el índice
  WHERE fecha_pedido >= :d AND fecha_pedido < :d + 1

  WHERE fecha_pedido >= DATE '2024-01-01'
    AND fecha_pedido <  DATE '2025-01-01'

  -- Para búsquedas case-insensitive: índice basado en función
  -- CREATE INDEX idx_cli_nombre_upper ON clientes(UPPER(nombre));
  WHERE UPPER(nombre) = 'GARCIA'
  ```
- **Nota:** Este principio se conoce como SARGability (Search ARGument Ability). Una condición es SARGable cuando el optimizador puede usarla para buscar directamente en un índice.

### [PERF-004] SQL dentro de un bucle PL/SQL (N+1 query problem)

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** Ejecutar una consulta SQL por cada iteración de un bucle genera N context switches. Es siempre mejor resolver el problema con una sola consulta SQL con JOIN.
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

### [PERF-005] COMMIT dentro de un bucle de procesamiento masivo

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** Hacer COMMIT en cada iteración genera overhead severo de redo log y checkpoint. Además, si el proceso se interrumpe, los datos quedan en estado parcialmente procesado sin posibilidad de rollback total. COMMIT fuera del bucle o cada N iteraciones con control de checkpoint.
- **Incorrecto:**
  ```sql
  FOR i IN 1..v_datos.COUNT LOOP
    INSERT INTO destino VALUES v_datos(i);
    COMMIT;  -- overhead extremo
  END LOOP;
  ```
- **Correcto:**
  ```sql
  FORALL i IN 1..v_datos.COUNT
    INSERT INTO destino VALUES v_datos(i);
  COMMIT;  -- un solo commit al final
  ```

### [PERF-012] LIKE comenzando con comodín % (impide uso de índice)

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** Un patrón LIKE que comienza con `%` (ej. `LIKE '%garcia%'`) fuerza un full table scan porque Oracle no puede usar un índice B-tree convencional para buscar por sufijo o substring. Para búsquedas de texto completo usar Oracle Text (CONTAINS, CATSEARCH).
- **Incorrecto:**
  ```sql
  SELECT * FROM clientes WHERE nombre LIKE '%garcia%';
  SELECT * FROM productos WHERE descripcion LIKE '%tornillo%';
  ```
- **Correcto:**
  ```sql
  -- Búsqueda por prefijo (puede usar índice)
  SELECT * FROM clientes WHERE nombre LIKE 'garcia%';

  -- Para búsqueda full-text usar Oracle Text
  SELECT * FROM productos WHERE CONTAINS(descripcion, 'tornillo') > 0;
  ```

### [PERF-013] Más de 1000 elementos en cláusula IN (ORA-01795)

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** Oracle limita a 1000 el número de expresiones en una lista IN. Superar ese límite lanza `ORA-01795: maximum number of expressions in a list is 1000`. La solución es usar una tabla temporal o un JOIN.
- **Incorrecto:**
  ```sql
  SELECT * FROM pedidos
   WHERE id IN (1, 2, 3, ..., 1001);  -- ORA-01795
  ```
- **Correcto:**
  ```sql
  -- Opción 1: tabla temporal
  INSERT INTO tmp_ids SELECT COLUMN_VALUE FROM TABLE(v_ids_collection);
  SELECT p.* FROM pedidos p JOIN tmp_ids t ON p.id = t.id;

  -- Opción 2: particionamiento de la lista en grupos de <=1000
  ```

### [PERF-016] Sin bind variables — hard parse en cada ejecución

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** Construir SQL con literales en vez de bind variables (`WHERE id = 123` en lugar de `WHERE id = :id`) fuerza un **hard parse** en cada ejecución: Oracle no puede reutilizar el cursor cacheado en la shared pool. Con muchas ejecuciones por segundo el resultado es contención en la shared pool, CPU elevada y planes de ejecución inestables. Además, es un vector de SQL injection.
- **Incorrecto:**
  ```sql
  -- Cada llamada con un id diferente genera un hard parse independiente
  EXECUTE IMMEDIATE
    'SELECT nombre FROM clientes WHERE id = ' || p_id
    INTO v_nombre;

  -- Idem en SQL estático con literales embebidos dinámicamente
  v_sql := 'UPDATE pedidos SET estado = ''PROCESADO'' WHERE id = ' || p_id;
  EXECUTE IMMEDIATE v_sql;
  ```
- **Correcto:**
  ```sql
  -- Bind variable: un único parse, el cursor se reutiliza
  EXECUTE IMMEDIATE
    'SELECT nombre FROM clientes WHERE id = :1'
    INTO v_nombre USING p_id;

  -- En SQL estático PL/SQL, los parámetros son bind variables automáticamente
  SELECT nombre INTO v_nombre FROM clientes WHERE id = p_id;
  ```
- **Nota:** En SQL estático de PL/SQL (`SELECT ... INTO`, `FOR r IN (...)`) Oracle usa bind variables automáticamente. El problema aparece al construir SQL dinámico con concatenación de valores.

### [PERF-014] ROWNUM con ORDER BY al mismo nivel de query (resultado incorrecto)

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** `ROWNUM` se asigna antes de que se aplique el ORDER BY. Combinarlos al mismo nivel de query produce un resultado incorrecto: se toman N filas arbitrarias y luego se ordenan, en vez de ordenar y tomar las primeras N. Usar una subquery o ROW_NUMBER() OVER.
- **Incorrecto:**
  ```sql
  SELECT * FROM pedidos
   WHERE ROWNUM <= 10
   ORDER BY fecha DESC;  -- ordena 10 filas aleatorias, no las 10 más recientes
  ```
- **Correcto:**
  ```sql
  SELECT * FROM (
    SELECT * FROM pedidos ORDER BY fecha DESC
  ) WHERE ROWNUM <= 10;

  -- O mejor con ROW_NUMBER (Oracle 12+):
  SELECT * FROM pedidos
   ORDER BY fecha DESC
   FETCH FIRST 10 ROWS ONLY;
  ```

---

### 🟡 Mayor

### [PERF-006] BULK COLLECT sin LIMIT en colecciones de tamaño potencialmente grande

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Aunque el volumen actual sea pequeño, sin LIMIT es una bomba de tiempo cuando los datos crecen. Usar siempre LIMIT, incluso si hoy el volumen parece controlado.

### [PERF-007] Uso de DISTINCT innecesario

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** DISTINCT fuerza un sort de todos los resultados. Si los datos ya son únicos por diseño (join por PK, GROUP BY exhaustivo), el DISTINCT es overhead puro. Revisar si el DISTINCT esconde un problema de JOIN cartesiano.

### [PERF-008] Subconsultas correlacionadas en el SELECT

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** Una subconsulta correlacionada en la lista SELECT se re-ejecuta para cada fila del resultado externo. Con N filas son N ejecuciones de la subconsulta. Sustituir por JOIN.
- **Incorrecto:**
  ```sql
  SELECT p.id,
         (SELECT nombre FROM clientes c WHERE c.id = p.cliente_id) AS nombre
    FROM pedidos p;
  ```
- **Correcto:**
  ```sql
  SELECT p.id, c.nombre
    FROM pedidos p
    JOIN clientes c ON c.id = p.cliente_id;
  ```

### [PERF-009] FORALL sin SAVE EXCEPTIONS cuando se procesan datos potencialmente inválidos

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Para operaciones batch donde algunos registros pueden fallar por restricciones de integridad, SAVE EXCEPTIONS permite continuar procesando y registrar los errores individuales en vez de abortar todo.

### [PERF-017] Conversión implícita de tipos en predicados de filtro

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Comparar una columna con un literal o bind variable de tipo diferente fuerza a Oracle a convertir implícitamente uno de los dos operandos. Si la conversión recae sobre la columna indexada, Oracle no puede usar el índice y hace full scan. Si recae sobre el literal, el resultado puede ser incorrecto en bordes de conversión.
- **Incorrecto:**
  ```sql
  -- columna NUMBER comparada con literal VARCHAR2 — Oracle convierte la columna
  WHERE id_cliente = '12345'

  -- columna VARCHAR2 comparada con número — Oracle aplica TO_NUMBER a la columna
  WHERE codigo_postal = 28001
  ```
- **Correcto:**
  ```sql
  WHERE id_cliente = 12345       -- NUMBER con NUMBER

  WHERE codigo_postal = '28001'  -- VARCHAR2 con VARCHAR2
  ```
- **Nota:** Tipar correctamente los bind variables en el código de aplicación es igual de importante: un bind variable declarado como String comparado con una columna NUMBER causa el mismo problema.

### [PERF-015] PLS_INTEGER en vez de NUMBER para variables enteras

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** `NUMBER` usa aritmética de librería (software). `PLS_INTEGER` usa aritmética de hardware y requiere menos almacenamiento. Para contadores, índices de bucle y cualquier entero que cabe en 32 bits, usar PLS_INTEGER o SIMPLE_INTEGER es significativamente más rápido.
- **Incorrecto:**
  ```sql
  DECLARE
    v_contador NUMBER;       -- aritmética software
    v_indice   NUMBER(5);    -- también aritmética software
  BEGIN
    FOR v_contador IN 1..1000000 LOOP ...
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_contador PLS_INTEGER;  -- aritmética hardware
    v_indice   PLS_INTEGER;
  BEGIN
    FOR v_contador IN 1..1000000 LOOP ...
  ```

---

### 🔵 Menor

### [PERF-018] OR en predicados de filtro que impide acceso por índice

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Una condición `WHERE a = :x OR b = :y` sobre columnas con índices separados puede forzar al optimizador a hacer un full table scan en lugar de dos index range scans combinados. Reescribir con `UNION ALL` (cuando semánticamente correcto) permite que cada rama use su propio índice.
- **Incorrecto:**
  ```sql
  SELECT * FROM pedidos
   WHERE cliente_id = :id OR comercial_id = :id;
  ```
- **Correcto:**
  ```sql
  SELECT * FROM pedidos WHERE cliente_id  = :id
  UNION ALL
  SELECT * FROM pedidos WHERE comercial_id = :id
    AND cliente_id != :id;  -- evitar duplicados si ambas columnas pueden coincidir
  ```
- **Nota:** Aplicar solo cuando haya evidencia de degradación de rendimiento (EXPLAIN PLAN). No es una regla absoluta: el optimizador a veces resuelve OR correctamente con index merge o bitmap and.

### [PERF-019] Función analítica en vez de subconsulta correlacionada para rankings y acumulados

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Calcular rankings, valores acumulados o "último registro por grupo" con subconsultas correlacionadas ejecuta una subquery por cada fila. Las funciones analíticas (`ROW_NUMBER()`, `RANK()`, `SUM() OVER`, `LAG/LEAD`) resuelven el mismo problema en un único paso del plan de ejecución.
- **Incorrecto:**
  ```sql
  -- "Último pedido de cada cliente" con subconsulta correlacionada
  SELECT p.*
    FROM pedidos p
   WHERE p.fecha = (SELECT MAX(p2.fecha)
                     FROM pedidos p2
                    WHERE p2.cliente_id = p.cliente_id);
  ```
- **Correcto:**
  ```sql
  SELECT *
    FROM (
      SELECT p.*,
             ROW_NUMBER() OVER (PARTITION BY cliente_id ORDER BY fecha DESC) AS rn
        FROM pedidos p
    )
   WHERE rn = 1;
  ```

### [PERF-010] VARCHAR2 sobredimensionado en variables locales

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** `VARCHAR2(32767)` para una variable que siempre tendrá menos de 50 caracteres no impacta al rendimiento pero sí a la legibilidad y al mantenimiento. Declarar el tamaño más aproximado a la realidad.

---

## Referencia rápida: cuándo usar cada técnica

| Volumen | Técnica recomendada |
|---------|---------------------|
| < 100 filas | PL/SQL row-by-row es aceptable |
| 100 – 10.000 | BULK COLLECT + FORALL (LIMIT opcional) |
| > 10.000 | BULK COLLECT con LIMIT 500-1000 + FORALL + COMMIT por lote |
| > 1M o crítico | Pure SQL (INSERT INTO...SELECT, MERGE) sin PL/SQL |
