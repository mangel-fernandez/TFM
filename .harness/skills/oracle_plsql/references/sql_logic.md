# Referencia: Lógica SQL

## Reglas por severidad

### 🔴 Bloqueante

### [SQL-001] DELETE o UPDATE sin cláusula WHERE

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Un DELETE o UPDATE sin WHERE modifica o elimina todas las filas de la tabla. Esta es una de las causas más comunes de pérdida catastrófica de datos en producción. Si la intención es realmente afectar a todas las filas, debe indicarse con un comentario explícito que lo justifique.
- **Incorrecto:**
  ```sql
  DELETE FROM pedidos;          -- elimina TODAS las filas

  UPDATE clientes SET activo = 0;  -- desactiva TODOS los clientes
  ```
- **Correcto:**
  ```sql
  DELETE FROM pedidos WHERE fecha_pedido < TRUNC(SYSDATE) - 365;

  UPDATE clientes SET activo = 0 WHERE fecha_baja IS NOT NULL;
  ```

---

### 🟠 Crítico

### [SQL-002] NULL comparado con = en vez de IS NULL / IS NOT NULL

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** En SQL, NULL no es un valor sino la ausencia de valor. Ningún valor es igual a NULL, ni siquiera NULL mismo. Una condición `columna = NULL` siempre es UNKNOWN (nunca TRUE), por lo que nunca filtra ni selecciona filas. Usar siempre `IS NULL` o `IS NOT NULL`.
- **Incorrecto:**
  ```sql
  SELECT * FROM pedidos WHERE fecha_entrega = NULL;    -- nunca devuelve filas

  SELECT * FROM clientes WHERE email != NULL;          -- tampoco devuelve filas
  ```
- **Correcto:**
  ```sql
  SELECT * FROM pedidos WHERE fecha_entrega IS NULL;

  SELECT * FROM clientes WHERE email IS NOT NULL;
  ```

### [SQL-003] NOT IN con subquery que puede devolver NULL

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** Si la subquery de un NOT IN devuelve al menos un NULL, toda la expresión NOT IN se evalúa como UNKNOWN y la query no devuelve ninguna fila. Este es un bug silencioso muy común. Usar NOT EXISTS que maneja NULL correctamente.
- **Incorrecto:**
  ```sql
  -- Si algún pedido tiene cliente_id NULL, esta query devuelve 0 filas
  SELECT * FROM clientes
   WHERE id NOT IN (SELECT cliente_id FROM pedidos);
  ```
- **Correcto:**
  ```sql
  SELECT c.*
    FROM clientes c
   WHERE NOT EXISTS (
     SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id
   );
  ```
- **Nota:** También puede añadirse `WHERE cliente_id IS NOT NULL` en la subquery como solución alternativa.

### [SQL-004] INSERT sin lista de columnas explícita

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** `INSERT INTO tabla VALUES (...)` sin especificar columnas depende del orden en que están definidas las columnas en el DDL. Si se añade, elimina o reordena una columna, el INSERT produce resultados incorrectos o falla. Siempre especificar la lista de columnas.
- **Incorrecto:**
  ```sql
  INSERT INTO pedidos VALUES (v_id, v_cliente, v_fecha, v_total);
  ```
- **Correcto:**
  ```sql
  INSERT INTO pedidos (id, cliente_id, fecha_pedido, total)
  VALUES (v_id, v_cliente, v_fecha, v_total);
  ```

---

### 🟡 Mayor

### [SQL-005] ROWNUM con ORDER BY al mismo nivel de la query

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** ROWNUM se asigna antes de que se aplique el ORDER BY. Combinarlos en el mismo nivel selecciona N filas arbitrarias y luego las ordena, no las N primeras según el criterio de orden. Ver también PERF-014.
- **Incorrecto:**
  ```sql
  SELECT * FROM pedidos WHERE ROWNUM <= 10 ORDER BY fecha DESC;
  ```
- **Correcto:**
  ```sql
  SELECT * FROM (SELECT * FROM pedidos ORDER BY fecha DESC)
   WHERE ROWNUM <= 10;
  ```

### [SQL-006] Condición WHERE siempre verdadera o siempre falsa

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** Una condición WHERE que es incondicionalmente TRUE (ej. `WHERE 1=1` sin propósito, `WHERE columna IS NOT NULL` sobre columna NOT NULL) o FALSE (ej. `WHERE 1=0`, `WHERE columna = 'valor_imposible'`) es lógicamente inútil y confunde al lector. La condición verdadera devuelve todas las filas aunque parezca filtrar.
- **Incorrecto:**
  ```sql
  IF TRUE THEN  -- condición siempre true
    procesar;
  END IF;

  SELECT * FROM clientes WHERE 1 = 1;  -- sin filtro real
  ```

### [SQL-007] Condición WHERE contradictoria (nunca devuelve filas)

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** Una condición WHERE imposible por definición (ej. `WHERE activo = 'S' AND activo = 'N'`, `WHERE id > 100 AND id < 50`) hace que la query nunca devuelva filas. Indica un error lógico en las condiciones.
- **Incorrecto:**
  ```sql
  SELECT * FROM pedidos
   WHERE estado = 'ACTIVO'
     AND estado = 'CERRADO';  -- imposible: estado no puede ser ambos a la vez
  ```

### [SQL-008] TO_DATE o TO_TIMESTAMP sin formato explícito

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** `TO_DATE('01/01/2024')` sin formato explícito depende del parámetro `NLS_DATE_FORMAT` de la sesión. Si la sesión tiene un formato diferente al esperado, la conversión falla o produce una fecha incorrecta. Siempre especificar el formato.
- **Incorrecto:**
  ```sql
  v_fecha := TO_DATE('01/01/2024');          -- depende de NLS_DATE_FORMAT
  v_ts    := TO_TIMESTAMP('2024-01-01 10:00'); -- ídem
  ```
- **Correcto:**
  ```sql
  v_fecha := TO_DATE('01/01/2024', 'DD/MM/YYYY');
  v_ts    := TO_TIMESTAMP('2024-01-01 10:00:00', 'YYYY-MM-DD HH24:MI:SS');
  ```

### [SQL-009] TO_NUMBER sin formato explícito

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** `TO_NUMBER` sin formato depende de `NLS_NUMERIC_CHARACTERS` para el separador decimal y de miles. En entornos con configuraciones locales diferentes (`,` vs `.` como decimal), produce resultados incorrectos o falla con `ORA-01722: invalid number`.
- **Incorrecto:**
  ```sql
  v_valor := TO_NUMBER('1.234,56');  -- puede fallar según NLS_NUMERIC_CHARACTERS
  ```
- **Correcto:**
  ```sql
  v_valor := TO_NUMBER('1.234,56', '9G999D99', 'NLS_NUMERIC_CHARACTERS=,.';
  ```

### [SQL-010] NATURAL JOIN — frágil ante cambios de esquema

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** `NATURAL JOIN` une implícitamente por todas las columnas con el mismo nombre en ambas tablas. Si se añade una columna con nombre coincidente en alguna tabla, el join cambia de comportamiento sin ningún error ni aviso, produciendo resultados incorrectos silenciosamente.
- **Incorrecto:**
  ```sql
  SELECT * FROM empleados NATURAL JOIN departamentos;
  ```
- **Correcto:**
  ```sql
  SELECT e.*, d.nombre AS departamento
    FROM empleados e
    JOIN departamentos d ON d.id = e.departamento_id;
  ```

### [SQL-011] CROSS JOIN accidental (producto cartesiano)

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** Una query con múltiples tablas en el FROM sin condición de JOIN produce un producto cartesiano. Con tablas grandes esto genera millones de filas inesperadas y puede agotar la memoria. Generalmente es un error: falta la condición ON o WHERE de join.
- **Incorrecto:**
  ```sql
  SELECT c.nombre, p.id
    FROM clientes c, pedidos p;  -- producto cartesiano: N_clientes * N_pedidos filas
  ```
- **Correcto:**
  ```sql
  SELECT c.nombre, p.id
    FROM clientes c
    JOIN pedidos p ON p.cliente_id = c.id;
  ```

### [SQL-012] DECODE en vez de CASE (función legacy de Oracle)

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** `DECODE` es una función propietaria de Oracle anterior al estándar SQL. `CASE` es el estándar ANSI, más legible, más potente (soporta condiciones arbitrarias, no solo igualdad) y puede usarse directamente en PL/SQL. Migrar todo DECODE a CASE.
- **Incorrecto:**
  ```sql
  SELECT DECODE(estado, 'A', 'Activo', 'I', 'Inactivo', 'Desconocido')
    FROM clientes;
  ```
- **Correcto:**
  ```sql
  SELECT CASE estado
           WHEN 'A' THEN 'Activo'
           WHEN 'I' THEN 'Inactivo'
           ELSE 'Desconocido'
         END AS estado_desc
    FROM clientes;
  ```
- **Nota:** DECODE tiene excepción cuando solo hay un case (un search y un result): CASE sería menos legible en ese caso concreto.

### [SQL-013] VARCHAR o CHAR en vez de VARCHAR2

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Oracle recomienda usar `VARCHAR2` en lugar de `VARCHAR` (cuyo comportamiento podría cambiar en futuras versiones de Oracle). `CHAR` ocupa espacio fijo y rellena con espacios, lo que complica las comparaciones. Usar `VARCHAR2` para cadenas variables.
- **Incorrecto:**
  ```sql
  DECLARE
    v_nombre VARCHAR(100);
    v_tipo   CHAR(1);
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_nombre VARCHAR2(100);
    v_tipo   VARCHAR2(1);
  ```

### [SQL-014] Tipos LONG / LONG RAW deprecated

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Los tipos `LONG` y `LONG RAW` están deprecated desde Oracle 8i. Solo pueden aparecer una vez por tabla, no se pueden usar en funciones ni subqueries, y tienen limitaciones severas. Migrar a `CLOB` / `BLOB` respectivamente.
- **Incorrecto:**
  ```sql
  CREATE TABLE documentos (
    id       NUMBER,
    contenido LONG  -- deprecated
  );
  ```
- **Correcto:**
  ```sql
  CREATE TABLE documentos (
    id        NUMBER,
    contenido CLOB
  );
  ```

### [SQL-015] NUMBER sin precisión ni escala

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** `NUMBER` sin precisión ni escala almacena hasta 38 dígitos con escala flotante. Es correcto para cálculos matemáticos de alta precisión, pero para campos de negocio (precios, cantidades, identificadores) es preferible especificar la precisión y escala para documentar el rango esperado y evitar datos inesperados.
- **Incorrecto:**
  ```sql
  CREATE TABLE precios (
    precio NUMBER,     -- ¿entero? ¿decimal? ¿cuántos dígitos?
    cantidad NUMBER
  );
  ```
- **Correcto:**
  ```sql
  CREATE TABLE precios (
    precio   NUMBER(12, 2),  -- hasta 999.999.999,99
    cantidad NUMBER(10)      -- entero hasta 9.999.999.999
  );
  ```

### [SQL-016] SELECT * sin columnas explícitas

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** `SELECT *` en código de producción es frágil: cualquier cambio en el DDL de la tabla (añadir, eliminar o reordenar columnas) puede romper el código que consume los resultados. Especificar siempre las columnas necesarias explícitamente. Ver también CUR-002.

---

### 🔵 Menor

### [SQL-017] Tablas sin alias en queries multi-tabla

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Sin alias, las referencias a columnas en queries con múltiples tablas son ambiguas o redundantemente largas. Los alias cortos (una o dos letras) mejoran la legibilidad y son obligatorios cuando dos tablas tienen columnas con el mismo nombre.
- **Incorrecto:**
  ```sql
  SELECT clientes.id, clientes.nombre, pedidos.fecha_pedido
    FROM clientes JOIN pedidos ON pedidos.cliente_id = clientes.id;
  ```
- **Correcto:**
  ```sql
  SELECT c.id, c.nombre, p.fecha_pedido
    FROM clientes c
    JOIN pedidos p ON p.cliente_id = c.id;
  ```

### [SQL-018] Columnas sin alias en SELECT con expresiones calculadas

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Las expresiones calculadas (funciones, concatenaciones, aritmética) en un SELECT producen columnas con nombres generados automáticamente o nombres crípticos. Siempre dar alias descriptivos a columnas calculadas.
- **Incorrecto:**
  ```sql
  SELECT c.nombre || ' ' || c.apellido,
         NVL(SUM(p.importe), 0),
         TRUNC(SYSDATE) - c.fecha_alta
    FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id
   GROUP BY c.nombre, c.apellido, c.fecha_alta;
  ```
- **Correcto:**
  ```sql
  SELECT c.nombre || ' ' || c.apellido AS nombre_completo,
         NVL(SUM(p.importe), 0)        AS total_pedidos,
         TRUNC(SYSDATE) - c.fecha_alta AS dias_como_cliente
    FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id
   GROUP BY c.nombre, c.apellido, c.fecha_alta;
  ```

### [SQL-019] UNION en vez de UNION ALL cuando no hay duplicados posibles

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** `UNION` elimina duplicados ejecutando un sort implícito sobre todos los resultados. Si por diseño los dos conjuntos no pueden tener filas duplicadas (ej. se unen tablas diferentes con rangos de PK distintos), `UNION ALL` es más eficiente al evitar el sort.
- **Incorrecto:**
  ```sql
  SELECT id FROM pedidos_2023
  UNION  -- sort + dedup innecesario si los IDs son disjuntos
  SELECT id FROM pedidos_2024;
  ```
- **Correcto:**
  ```sql
  SELECT id FROM pedidos_2023
  UNION ALL  -- sin sort, más rápido
  SELECT id FROM pedidos_2024;
  ```

### [SQL-020] FULL OUTER JOIN sin justificación clara

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Un FULL OUTER JOIN devuelve filas de ambas tablas aunque no tengan correspondencia. Es el tipo de join menos común y su uso debe estar bien justificado. En muchos casos indica un problema de diseño del modelo de datos o puede ser sustituido por LEFT JOIN más eficiente.

### [SQL-021] Uso de sintaxis antigua de JOIN (coma en FROM con WHERE)

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** La sintaxis `FROM tabla1, tabla2 WHERE tabla1.id = tabla2.fk` es anterior al estándar ANSI SQL-92. La sintaxis explícita con `JOIN ... ON` es más legible, menos propensa a productos cartesianos accidentales y estándar desde hace más de 30 años.
- **Incorrecto:**
  ```sql
  SELECT c.nombre, p.fecha_pedido
    FROM clientes c, pedidos p
   WHERE p.cliente_id = c.id
     AND c.activo = 1;
  ```
- **Correcto:**
  ```sql
  SELECT c.nombre, p.fecha_pedido
    FROM clientes c
    JOIN pedidos p ON p.cliente_id = c.id
   WHERE c.activo = 1;
  ```

---

### [SQL-022] DISTINCT para enmascarar duplicados de un JOIN mal planteado

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Usar `DISTINCT` para eliminar duplicados sin entender de dónde vienen normalmente enmascara un JOIN que produce producto cartesiano parcial o una relación 1-N no tratada correctamente. El DISTINCT añade un sort implícito costoso y oculta el bug de fondo; los duplicados hay que eliminarlos en la causa, no en el síntoma.
- **Incorrecto:**
  ```sql
  -- DISTINCT porque el JOIN con pedidos multiplica las filas de clientes
  SELECT DISTINCT c.id, c.nombre
    FROM clientes c
    JOIN pedidos p ON p.cliente_id = c.id
   WHERE c.activo = 1;
  ```
- **Correcto:**
  ```sql
  -- EXISTS verifica existencia sin multiplicar filas
  SELECT c.id, c.nombre
    FROM clientes c
   WHERE c.activo = 1
     AND EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id);
  ```
- **Nota:** `DISTINCT` es legítimo cuando se necesita deduplicar un conjunto que puede tener duplicados reales por diseño (ej. UNION sin ALL, agregaciones de vistas). La señal de alerta es cuando aparece justo después de añadir un JOIN.

### [SQL-023] ORDER BY innecesario dentro de subconsultas o vistas inline

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Oracle ignora el `ORDER BY` en subconsultas y vistas inline salvo cuando va acompañado de `ROWNUM`, `FETCH FIRST` o una función analítica que dependa del orden. Incluirlo sin propósito confunde al lector (sugiere que el orden está garantizado cuando no lo está) y puede añadir overhead de sort innecesario.
- **Incorrecto:**
  ```sql
  SELECT *
    FROM (
      SELECT id, nombre, fecha
        FROM clientes
       ORDER BY fecha DESC  -- ignorado por Oracle en la subquery
    )
   WHERE ROWNUM <= 100;
  ```
- **Correcto:**
  ```sql
  -- Si el ORDER BY es para el ROWNUM, mover fuera o usar FETCH:
  SELECT id, nombre, fecha
    FROM clientes
   ORDER BY fecha DESC
   FETCH FIRST 100 ROWS ONLY;
  ```
