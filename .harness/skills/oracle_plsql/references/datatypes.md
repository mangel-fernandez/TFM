# Referencia: Tipos de Datos PL/SQL

## Reglas por severidad

### 🔴 Bloqueante

### [TIPO-001] VARCHAR2 o NVARCHAR2 declarado sin tamaño (PLS-00215)

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Los tipos de cadena `VARCHAR2` y `NVARCHAR2` requieren una restricción de tamaño en PL/SQL. Omitirla lanza `PLS-00215: String length constraints must be in range (1 .. 32767)` en tiempo de ejecución.
- **Incorrecto:**
  ```sql
  DECLARE
    v_nombre VARCHAR2;   -- PLS-00215
    v_desc   NVARCHAR2;  -- PLS-00215
  BEGIN
    NULL;
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_nombre VARCHAR2(200);
    v_desc   NVARCHAR2(500);
  BEGIN
    NULL;
  END;
  ```
- **Nota:** En parámetros formales de subprogramas, VARCHAR2 sin tamaño sí es válido (el tamaño lo determina el argumento actual). Esta regla aplica a declaraciones de variables locales y campos de tipos.

### [TIPO-002] Variable NOT NULL sin valor inicial (PLS-00218)

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Una variable declarada con la restricción `NOT NULL` debe inicializarse inmediatamente. No puede inicializarse implícitamente a NULL como las variables ordinarias. Omitir el valor inicial lanza `PLS-00218: a variable declared NOT NULL must have an initialization assignment`.
- **Incorrecto:**
  ```sql
  DECLARE
    v_contador PLS_INTEGER NOT NULL;  -- PLS-00218
    v_nombre   VARCHAR2(100) NOT NULL; -- PLS-00218
  BEGIN
    NULL;
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_contador PLS_INTEGER   NOT NULL := 0;
    v_nombre   VARCHAR2(100) NOT NULL := 'DESCONOCIDO';
  BEGIN
    NULL;
  END;
  ```

### [TIPO-003] Constante declarada sin valor inicial (PLS-00322)

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Una constante MUST ser inicializada en su declaración. No se puede declarar una constante sin valor, ya que nunca podría asignársele uno después. Lanza `PLS-00322: declaration of a constant 'X' must contain an initialization assignment`.
- **Incorrecto:**
  ```sql
  DECLARE
    c_max_intentos CONSTANT NUMBER;  -- PLS-00322
  BEGIN
    NULL;
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    c_max_intentos CONSTANT NUMBER := 3;
  BEGIN
    NULL;
  END;
  ```

### [TIPO-004] FLOAT con escala especificada (PLS-00510)

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Los tipos de coma flotante (`FLOAT`, `DOUBLE PRECISION`, `REAL`) no pueden llevar restricción de escala. Intentar especificarla lanza `PLS-00510: Float cannot have scale`.
- **Incorrecto:**
  ```sql
  DECLARE
    v_precio FLOAT(10, 3);  -- PLS-00510: Float cannot have scale
  BEGIN
    NULL;
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_precio FLOAT(10);  -- solo precisión, sin escala
  BEGIN
    NULL;
  END;
  ```

### [TIPO-005] Constraint inválido sobre tipo no constrained (PLS-00566)

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Algunos tipos de datos no pueden ser constrained (BLOB, CLOB, DATE, BOOLEAN, etc.). Intentar añadirles un constraint de tamaño lanza `PLS-00566: type name "X" cannot be constrained`.
- **Incorrecto:**
  ```sql
  DECLARE
    v_imagen  BLOB(4000);   -- PLS-00566: BLOB cannot be constrained
    v_fecha   DATE(10);     -- PLS-00566: DATE cannot be constrained
    v_flag    BOOLEAN(1);   -- PLS-00566: BOOLEAN cannot be constrained
  BEGIN
    NULL;
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_imagen  BLOB;
    v_fecha   DATE;
    v_flag    BOOLEAN;
  BEGIN
    NULL;
  END;
  ```

### [TIPO-006] Constraint sobre %TYPE (PLS-00573)

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** No se puede añadir una restricción de tamaño a un tipo declarado con `%TYPE`. El tipo ya hereda sus restricciones de la columna o variable referenciada. Intentarlo lanza `PLS-00573: cannot apply constraint to an attribute that uses %TYPE`.
- **Incorrecto:**
  ```sql
  DECLARE
    v_nombre clientes.nombre%TYPE(50);  -- PLS-00573
  BEGIN
    NULL;
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_nombre clientes.nombre%TYPE;  -- hereda el tipo y tamaño de la columna
  BEGIN
    NULL;
  END;
  ```

### [TIPO-007] RANGE en tipo INTEGER (PLS-00572)

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** La cláusula RANGE es exclusiva de los subtipos (`SUBTYPE ... RANGE ...`). Intentar usarla directamente en una declaración de variable INTEGER lanza `PLS-00572: improper constraint form used`.
- **Incorrecto:**
  ```sql
  DECLARE
    v_mes INTEGER RANGE 1..12;  -- PLS-00572: sintaxis incorrecta
  BEGIN
    NULL;
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    SUBTYPE t_mes IS INTEGER RANGE 1..12;
    v_mes t_mes;
  BEGIN
    NULL;
  END;
  ```

### [TIPO-008] NCHAR con tamaño en bytes en lugar de caracteres

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Para tipos NCHAR/NVARCHAR2, el tamaño siempre se interpreta en caracteres, no en bytes, independientemente del parámetro `NLS_LENGTH_SEMANTICS` de la sesión. Asumir que el tamaño es en bytes puede producir truncaciones inesperadas con caracteres multibyte (CJK, emojis).
- **Incorrecto:**
  ```sql
  -- Asumiendo que 100 es bytes: un carácter CJK de 3 bytes ocupa
  -- 3 "bytes" pero solo 1 "carácter", por lo que caben ~33 caracteres, no 100
  v_texto NVARCHAR2(100);  -- el tamaño es SIEMPRE en caracteres para NVARCHAR2
  ```
- **Nota:** Para VARCHAR2, el comportamiento depende de `NLS_LENGTH_SEMANTICS`. En bases de datos Unicode (AL32UTF8) se recomienda usar `VARCHAR2(N CHAR)` para claridad.

---

### 🟡 Mayor

### [TIPO-009] Tipo MLSLABEL deprecated

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** El tipo `MLSLABEL` (Multilevel Security Label) está deprecated desde Oracle 8 y solo mantiene compatibilidad con Trusted Oracle. Desde Oracle 8i su único valor posible es NULL. Debe eliminarse de cualquier código nuevo o migración.
- **Incorrecto:**
  ```sql
  DECLARE
    v_etiqueta MLSLABEL;  -- deprecated desde Oracle 8
  BEGIN
    NULL;
  END;
  ```
- **Correcto:**
  ```sql
  -- Eliminar el campo o reemplazar por el tipo apropiado según el caso de uso
  ```

### [TIPO-010] ROWID / UROWID como tipo de dato en lógica de negocio

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Usar ROWID como clave de negocio o como referencia persistente entre operaciones es frágil. El ROWID de una fila puede cambiar tras una operación de reorganización de tablas (ej. MOVE, export/import). Para referencias persistentes usar la clave primaria.
- **Incorrecto:**
  ```sql
  DECLARE
    v_rowid ROWID;
  BEGIN
    SELECT ROWID INTO v_rowid FROM clientes WHERE id = p_id;
    -- almacenar v_rowid para uso posterior es peligroso
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_id clientes.id%TYPE;
  BEGIN
    SELECT id INTO v_id FROM clientes WHERE codigo = p_codigo;
    -- usar v_id (clave de negocio) para referencias persistentes
  END;
  ```

---

### 🔵 Menor

### [TIPO-011] PLS_INTEGER en vez de NUMBER para contadores enteros

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Para variables que almacenan enteros (contadores, índices de bucle, identificadores de tamaño < 2^31), `PLS_INTEGER` es más eficiente que `NUMBER`. Usa aritmética de hardware y requiere menos memoria. Para enteros NOT NULL que no desbordan, `SIMPLE_INTEGER` es aún más rápido.
- **Incorrecto:**
  ```sql
  DECLARE
    v_contador NUMBER := 0;
    v_total    NUMBER(5) := 0;
  BEGIN
    FOR v_contador IN 1..1000000 LOOP ...
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_contador PLS_INTEGER := 0;
    v_total    PLS_INTEGER := 0;
  BEGIN
    FOR v_contador IN 1..1000000 LOOP ...
  ```

### [TIPO-012] SIMPLE_INTEGER en vez de PLS_INTEGER si se garantiza NOT NULL

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** `SIMPLE_INTEGER` es un subtipo de `PLS_INTEGER` con la restricción NOT NULL y sin comprobación de overflow. Es el tipo entero más eficiente de PL/SQL. Usarlo cuando la variable nunca será NULL y los valores están dentro del rango (-2^31+1 .. 2^31-1).
- **Incorrecto:**
  ```sql
  DECLARE
    v_indice PLS_INTEGER := 0;  -- si siempre es NOT NULL, puede ser SIMPLE_INTEGER
  BEGIN
    NULL;
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_indice SIMPLE_INTEGER := 0;  -- NOT NULL implícito, aritmética nativa sin overflow check
  BEGIN
    NULL;
  END;
  ```
- **Nota:** SIMPLE_INTEGER no tiene comprobación de overflow. Si el valor puede superar los límites del tipo, usar PLS_INTEGER para obtener una excepción en vez de wraparound silencioso.

### [TIPO-013] Inicialización explícita a NULL innecesaria en declaración de variable

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** En PL/SQL, todas las variables se inicializan automáticamente a NULL si no se especifica valor. Escribir `:= NULL` explícitamente es redundante y añade ruido visual sin ningún beneficio.
- **Incorrecto:**
  ```sql
  DECLARE
    v_nombre  VARCHAR2(100) := NULL;
    v_total   NUMBER        := NULL;
    v_fecha   DATE          := NULL;
  BEGIN
    NULL;
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_nombre  VARCHAR2(100);
    v_total   NUMBER;
    v_fecha   DATE;
  BEGIN
    NULL;
  END;
  ```
