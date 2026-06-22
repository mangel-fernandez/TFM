# Referencia: Manejo de Excepciones PL/SQL

## Reglas por severidad

### 🔴 Bloqueante

### [EXC-001] WHEN OTHERS THEN NULL — excepción tragada silenciosamente

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** El peor antipatrón de PL/SQL. Capturar cualquier excepción con NULL la descarta sin dejar rastro alguno. Los errores pasan desapercibidos y los datos pueden quedar en estado inconsistente.
- **Incorrecto:**
  ```sql
  BEGIN
    DELETE FROM pedidos WHERE id = p_id;
  EXCEPTION
    WHEN OTHERS THEN NULL;  -- el DELETE puede fallar sin que nadie lo sepa
  END;
  ```
- **Correcto:**
  ```sql
  BEGIN
    DELETE FROM pedidos WHERE id = p_id;
  EXCEPTION
    WHEN OTHERS THEN
      log_error(SQLCODE, SQLERRM, DBMS_UTILITY.FORMAT_ERROR_BACKTRACE);
      RAISE;
  END;
  ```

### [EXC-002] Exception handler sin RAISE ni logging

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Capturar una excepción sin loguearla ni relanzarla equivale a EXC-001. La operación fallida queda sin registro y el llamante no sabe qué ocurrió.
- **Incorrecto:**
  ```sql
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      v_resultado := NULL;  -- ¿fue un error o era esperado? Nadie lo sabrá.
  ```
- **Correcto:**
  ```sql
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      -- Comportamiento esperado: el cliente puede no existir
      v_resultado := NULL;
  ```
- **Nota:** Si el caso es verdaderamente esperado, documéntalo con un comentario explícito que justifique la ausencia de log.

### [EXC-010] WHEN OTHERS ausente completamente en bloques críticos

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Bloques BEGIN/END que ejecutan DML o lógica de negocio sin ningún handler de excepción propagan errores sin contexto adicional. Cualquier excepción no prevista aborta la transacción sin oportunidad de limpiar recursos o registrar el estado.
- **Incorrecto:**
  ```sql
  BEGIN
    INSERT INTO auditoria VALUES (p_usuario, SYSDATE, p_accion);
    UPDATE saldos SET importe = importe - p_monto WHERE id = p_id;
    -- Si falla, no hay rastro de qué ocurrió ni cleanup
  END;
  ```
- **Correcto:**
  ```sql
  BEGIN
    INSERT INTO auditoria VALUES (p_usuario, SYSDATE, p_accion);
    UPDATE saldos SET importe = importe - p_monto WHERE id = p_id;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      RAISE_APPLICATION_ERROR(-20001, 'Saldo no encontrado para id: ' || p_id);
    WHEN OTHERS THEN
      log_error(SQLCODE, SQLERRM, DBMS_UTILITY.FORMAT_ERROR_BACKTRACE);
      RAISE;
  END;
  ```

### [EXC-011] WHEN OTHERS como único handler sin handlers específicos previos

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Usar solo WHEN OTHERS sin handlers específicos antes significa que errores esperados y manejables (NO_DATA_FOUND, TOO_MANY_ROWS, etc.) se tratan igual que errores inesperados. Se pierde la capacidad de reaccionar diferente según el tipo de error.
- **Incorrecto:**
  ```sql
  EXCEPTION
    WHEN OTHERS THEN
      log_error(SQLCODE, SQLERRM, DBMS_UTILITY.FORMAT_ERROR_BACKTRACE);
      RAISE;
  ```
- **Correcto:**
  ```sql
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      RETURN NULL;  -- caso esperado
    WHEN TOO_MANY_ROWS THEN
      RAISE_APPLICATION_ERROR(-20002, 'Datos inconsistentes: múltiples filas para ' || p_id);
    WHEN OTHERS THEN
      log_error(SQLCODE, SQLERRM, DBMS_UTILITY.FORMAT_ERROR_BACKTRACE);
      RAISE;
  ```

### [EXC-012] EXECUTE IMMEDIATE sin bloque de excepción

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** El SQL dinámico falla en tiempo de ejecución con errores que solo se conocen al ejecutar. Sin manejo de excepciones, cualquier fallo (tabla no existente, tipo incompatible, privilegios insuficientes) propaga un error sin contexto sobre el SQL que lo causó.
- **Incorrecto:**
  ```sql
  PROCEDURE ejecutar_ddl(p_sql IN VARCHAR2) IS
  BEGIN
    EXECUTE IMMEDIATE p_sql;
    -- si falla, no se sabe qué SQL ni por qué
  END;
  ```
- **Correcto:**
  ```sql
  PROCEDURE ejecutar_ddl(p_sql IN VARCHAR2) IS
  BEGIN
    EXECUTE IMMEDIATE p_sql;
  EXCEPTION
    WHEN OTHERS THEN
      log_error(SQLCODE, SQLERRM || ' | SQL: ' || SUBSTR(p_sql, 1, 500),
                DBMS_UTILITY.FORMAT_ERROR_BACKTRACE);
      RAISE;
  END;
  ```

---

### 🟠 Crítico

### [EXC-003] SQLERRM sin FORMAT_ERROR_BACKTRACE

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** `SQLERRM` solo muestra el mensaje del error, no dónde ocurrió en el código. Sin `DBMS_UTILITY.FORMAT_ERROR_BACKTRACE` es imposible saber en qué línea exacta falló el bloque.
- **Incorrecto:**
  ```sql
  log_error(SQLCODE, SQLERRM);
  ```
- **Correcto:**
  ```sql
  log_error(
    p_codigo  => SQLCODE,
    p_mensaje => SQLERRM,
    p_stack   => DBMS_UTILITY.FORMAT_ERROR_BACKTRACE
  );
  ```

### [EXC-004] RAISE_APPLICATION_ERROR con número fuera del rango válido

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** Los números válidos para RAISE_APPLICATION_ERROR son entre -20999 y -20000. Usar un número fuera de ese rango (ej. -1403) genera confusión con errores internos de Oracle.
- **Incorrecto:**
  ```sql
  RAISE_APPLICATION_ERROR(-1403, 'No encontrado');  -- -1403 es ORA-01403
  ```
- **Correcto:**
  ```sql
  RAISE_APPLICATION_ERROR(-20001, 'Registro no encontrado: ' || p_id);
  ```

### [EXC-005] Excepciones usadas para control de flujo normal

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** Las excepciones son para condiciones excepcionales, no para lógica de negocio ordinaria. Usarlas para controlar flujo normal degrada el rendimiento y oscurece la intención del código.
- **Incorrecto:**
  ```sql
  BEGIN
    SELECT id INTO v_id FROM clientes WHERE codigo = p_cod;
    v_existe := TRUE;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      v_existe := FALSE;
  END;
  ```
- **Correcto:**
  ```sql
  SELECT COUNT(*) INTO v_count FROM clientes WHERE codigo = p_cod;
  v_existe := (v_count > 0);
  ```

### [EXC-013] Excepción predefinida redefinida en el bloque de declaración

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** Redefinir una excepción predefinida de PL/SQL (NO_DATA_FOUND, TOO_MANY_ROWS, etc.) con el mismo nombre en el bloque de declaración oculta la excepción estándar. El handler WHEN capturará la excepción local, no la de Oracle, produciendo comportamiento inesperado.
- **Incorrecto:**
  ```sql
  DECLARE
    no_data_found EXCEPTION;  -- oculta la excepción estándar de Oracle
  BEGIN
    SELECT nombre INTO v_nom FROM clientes WHERE id = p_id;
  EXCEPTION
    WHEN no_data_found THEN  -- esta línea NUNCA se ejecutará por SELECT INTO
      v_nom := 'DESCONOCIDO';
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    e_cliente_sin_nombre EXCEPTION;  -- nombre descriptivo y único
  BEGIN
    SELECT nombre INTO v_nom FROM clientes WHERE id = p_id;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN  -- captura la excepción estándar correctamente
      v_nom := 'DESCONOCIDO';
  END;
  ```

### [EXC-014] WHEN THEN solo hace RAISE (re-raise innecesario)

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** Un handler que únicamente hace RAISE sin añadir contexto, logging, ni limpieza de recursos no aporta nada. Es código muerto que aumenta la complejidad sin beneficio.
- **Incorrecto:**
  ```sql
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      RAISE;  -- sin valor añadido, podría eliminarse
    WHEN OTHERS THEN
      RAISE;  -- ídem
  ```
- **Correcto:**
  ```sql
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      RAISE_APPLICATION_ERROR(-20010, 'Cliente no encontrado: ' || p_id);
    WHEN OTHERS THEN
      log_error(SQLCODE, SQLERRM, DBMS_UTILITY.FORMAT_ERROR_BACKTRACE);
      RAISE;
  ```

---

### 🟡 Mayor

### [EXC-006] Re-raise con RAISE genérico en lugar de añadir contexto

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Al hacer `RAISE` en el handler de OTHERS se pierde contexto del error original si no se logueó previamente. Preferible añadir contexto antes de propagar o usar RAISE_APPLICATION_ERROR para encapsular el error con información adicional.

### [EXC-007] Excepciones custom no declaradas en package spec

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Si un procedure en el body puede lanzar una excepción custom, debe declararse en la spec para que el llamante pueda manejarla correctamente. Las excepciones ocultas en el body son parte de la API implícita del package.

### [EXC-008] WHEN OTHERS con ROLLBACK en transacciones largas

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Un WHEN OTHERS que hace ROLLBACK en una transacción larga puede deshacer trabajo válido anterior. Mejor delimitar bloques BEGIN/EXCEPTION/END internos con savepoints para poder hacer rollback parcial.

### [EXC-015] CASE sin cláusula ELSE

- **Severidad:** 🟡 Mayor | Tipo: Error
- **Descripción:** Un CASE sin ELSE lanza `ORA-06592: CASE not found while executing CASE statement` si ninguna condición coincide. Siempre añadir ELSE para manejar el caso por defecto de forma controlada.
- **Incorrecto:**
  ```sql
  v_desc := CASE v_tipo
    WHEN 'A' THEN 'Activo'
    WHEN 'I' THEN 'Inactivo'
    -- si v_tipo = 'P', ORA-06592
  END;
  ```
- **Correcto:**
  ```sql
  v_desc := CASE v_tipo
    WHEN 'A' THEN 'Activo'
    WHEN 'I' THEN 'Inactivo'
    ELSE 'Estado desconocido: ' || v_tipo
  END;
  ```

### [EXC-016] IF/ELSIF sin ELSE final

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Una cadena IF/ELSIF sin ELSE final ignora silenciosamente los casos no contemplados. Si se añade un nuevo valor posible para la variable de control, el código no lo maneja y la lógica de negocio queda incompleta sin ningún aviso.
- **Incorrecto:**
  ```sql
  IF v_tipo = 'A' THEN
    procesar_activo;
  ELSIF v_tipo = 'I' THEN
    procesar_inactivo;
  -- si v_tipo = 'P', no pasa nada, sin aviso
  END IF;
  ```
- **Correcto:**
  ```sql
  IF v_tipo = 'A' THEN
    procesar_activo;
  ELSIF v_tipo = 'I' THEN
    procesar_inactivo;
  ELSE
    RAISE_APPLICATION_ERROR(-20020, 'Tipo no reconocido: ' || v_tipo);
  END IF;
  ```

### [EXC-017] EXCEPTION_INIT fuera de la sección de declaración del package

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** `PRAGMA EXCEPTION_INIT` asocia un código de error Oracle a una excepción declarada. Debe estar en la sección DECLARE del scope donde se usa la excepción. Colocarlo fuera (ej. en el cuerpo de un procedure en vez de en el package spec/body DECLARE) genera confusión sobre el alcance de la excepción.
- **Incorrecto:**
  ```sql
  CREATE OR REPLACE PACKAGE BODY pkg_datos AS
    PROCEDURE cargar IS
      e_fk_violation EXCEPTION;
    BEGIN
      PRAGMA EXCEPTION_INIT(e_fk_violation, -2292);  -- dentro del BEGIN, incorrecto
      INSERT INTO hijos VALUES (p_id);
    END;
  END;
  ```
- **Correcto:**
  ```sql
  CREATE OR REPLACE PACKAGE BODY pkg_datos AS
    e_fk_violation EXCEPTION;
    PRAGMA EXCEPTION_INIT(e_fk_violation, -2292);  -- en la sección DECLARE del package

    PROCEDURE cargar IS
    BEGIN
      INSERT INTO hijos VALUES (p_id);
    EXCEPTION
      WHEN e_fk_violation THEN
        RAISE_APPLICATION_ERROR(-20030, 'Violación de integridad referencial');
    END;
  END;
  ```

---

### 🔵 Menor

### [EXC-009] Nombre de excepción no descriptivo

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Los nombres de excepciones deben describir la condición de error, no ser genéricos como `e_error` o `e_exc`.
- **Incorrecto:**
  ```sql
  e_error     EXCEPTION;
  e_problema  EXCEPTION;
  ```
- **Correcto:**
  ```sql
  e_cliente_no_encontrado  EXCEPTION;
  e_saldo_insuficiente     EXCEPTION;
  e_fk_violada             EXCEPTION;
  ```

---

## Patrón de logging recomendado

```sql
PACKAGE BODY pkg_error_handler AS

  PROCEDURE log_and_raise(
    p_procedure IN VARCHAR2,
    p_mensaje   IN VARCHAR2 DEFAULT NULL
  ) IS
    PRAGMA AUTONOMOUS_TRANSACTION;
  BEGIN
    INSERT INTO app_error_log (
      fecha, usuario, procedure_name,
      sqlcode, sqlerrm, backtrace, mensaje_adicional
    ) VALUES (
      SYSDATE, USER, p_procedure,
      SQLCODE, SUBSTR(SQLERRM, 1, 4000),
      SUBSTR(DBMS_UTILITY.FORMAT_ERROR_BACKTRACE, 1, 4000),
      p_mensaje
    );
    COMMIT;
    RAISE;
  END;

END pkg_error_handler;
```
