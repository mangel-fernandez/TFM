# Referencia: Estructura y Complejidad PL/SQL

## Reglas por severidad

### 🔴 Bloqueante

### [STR-011] GOTO hacia atrás — reimplementación de bucle

- **Severidad:** 🔴 Bloqueante | Tipo: Mala práctica
- **Descripción:** Usar GOTO para saltar a una etiqueta anterior reimplementa un bucle de forma no estructurada. Es imposible de mantener y verificar la condición de terminación. PL/SQL tiene bucles LOOP, WHILE y FOR que son siempre preferibles.
- **Incorrecto:**
  ```sql
  DECLARE
    counter PLS_INTEGER := 1;
  BEGIN
    <<inicio_bucle>>
    DBMS_OUTPUT.PUT_LINE(counter);
    counter := counter + 1;
    IF counter <= 10 THEN
      GOTO inicio_bucle;  -- GOTO hacia atrás
    END IF;
  END;
  ```
- **Correcto:**
  ```sql
  BEGIN
    FOR counter IN 1..10 LOOP
      DBMS_OUTPUT.PUT_LINE(counter);
    END LOOP;
  END;
  ```

### [STR-012] END LOOP sin punto y coma (label mal interpretado como llamada a procedure)

- **Severidad:** 🔴 Bloqueante | Tipo: Error
- **Descripción:** Olvidar el punto y coma tras `END LOOP` hace que el identificador siguiente sea interpretado como un label del loop en vez de como una llamada a procedure, produciendo comportamiento completamente incorrecto sin error de compilación aparente.
- **Incorrecto:**
  ```sql
  LOOP
    EXIT;
  END LOOP  -- falta punto y coma

  mi_procedure;  -- interpretado como label, nunca se ejecuta
  ```
- **Correcto:**
  ```sql
  LOOP
    EXIT;
  END LOOP;

  mi_procedure;  -- se ejecuta correctamente
  ```

---

### 🟠 Crítico

### [STR-001] Procedure/Function con más de 200 líneas

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** Un objeto con más de 200 líneas es señal de que hace demasiadas cosas. Viola el principio de responsabilidad única y dificulta el testing, debugging y mantenimiento. Refactorizar en sub-procedures privados con nombres descriptivos.

### [STR-002] Anidamiento de estructuras de control mayor de 4 niveles

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** Más de 4 niveles de anidamiento (IF dentro de FOR dentro de IF...) hace el código imposible de leer y testear. Extraer el código interno a sub-functions o sub-procedures nombrados.
- **Incorrecto:**
  ```sql
  IF condicion1 THEN
    FOR i IN ... LOOP
      IF condicion2 THEN
        BEGIN
          IF condicion3 THEN       -- nivel 4
            IF condicion4 THEN     -- nivel 5, extraer a función
              procesar;
            END IF;
          END IF;
        END;
      END IF;
    END LOOP;
  END IF;
  ```

### [STR-003] Uso de GOTO

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** El GOTO hace el flujo de ejecución imposible de seguir. Oracle nunca requiere GOTO; siempre existe una alternativa estructurada con IF, LOOP, WHILE o subprogramas.

### [STR-004] Lógica de negocio compleja en triggers

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** Los triggers son difíciles de depurar, testear y mantener. La lógica de negocio en triggers ejecuta implícitamente y puede disparar efectos secundarios inesperados (mutating table, cascadas).
- **Incorrecto:**
  ```sql
  CREATE OR REPLACE TRIGGER trg_pedidos_bi
  BEFORE INSERT ON pedidos
  FOR EACH ROW
  BEGIN
    -- 80 líneas de lógica de negocio
  END;
  ```
- **Correcto:**
  ```sql
  CREATE OR REPLACE TRIGGER trg_pedidos_bi
  BEFORE INSERT ON pedidos
  FOR EACH ROW
  BEGIN
    pkg_pedidos.validar_antes_insercion(:NEW);
  END;
  ```

### [STR-013] Función sin RETURN en algún camino de ejecución (ORA-06503)

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** Una función que puede terminar sin ejecutar ningún RETURN lanza `ORA-06503: PL/SQL: Function returned without value` en tiempo de ejecución. Todos los caminos de ejecución posibles deben terminar con un RETURN explícito.
- **Incorrecto:**
  ```sql
  FUNCTION get_categoria(p_codigo IN VARCHAR2) RETURN VARCHAR2 IS
  BEGIN
    IF p_codigo = 'A' THEN
      RETURN 'Activo';
    ELSIF p_codigo = 'I' THEN
      RETURN 'Inactivo';
    END IF;
    -- si p_codigo = 'P', ORA-06503
  END;
  ```
- **Correcto:**
  ```sql
  FUNCTION get_categoria(p_codigo IN VARCHAR2) RETURN VARCHAR2 IS
  BEGIN
    IF p_codigo = 'A' THEN
      RETURN 'Activo';
    ELSIF p_codigo = 'I' THEN
      RETURN 'Inactivo';
    ELSE
      RETURN 'Desconocido';  -- siempre hay RETURN
    END IF;
  END;
  ```

### [STR-014] LOOP...END LOOP sin condición de salida explícita (bucle infinito)

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** Un bucle LOOP sin EXIT WHEN, RETURN, RAISE ni otra condición de salida es un bucle infinito. El compilador no detecta esta situación. Siempre asegurarse de que existe al menos una condición de salida reachable.
- **Incorrecto:**
  ```sql
  LOOP
    v_contador := v_contador + 1;
    -- nunca sale del bucle
  END LOOP;
  ```
- **Correcto:**
  ```sql
  LOOP
    v_contador := v_contador + 1;
    EXIT WHEN v_contador >= c_max_iteraciones;
  END LOOP;
  ```

### [STR-015] COMMIT o ROLLBACK en triggers no autónomos

- **Severidad:** 🟠 Crítico | Tipo: Error
- **Descripción:** Los triggers se ejecutan dentro de la transacción que disparó el DML. Hacer COMMIT o ROLLBACK dentro de un trigger no autónomo lanza `ORA-04092: cannot COMMIT in a trigger`. Si se necesita persistencia independiente, usar `PRAGMA AUTONOMOUS_TRANSACTION`.
- **Incorrecto:**
  ```sql
  CREATE OR REPLACE TRIGGER trg_auditoria_ai
  AFTER INSERT ON pedidos
  FOR EACH ROW
  BEGIN
    INSERT INTO log_auditoria VALUES (:NEW.id, SYSDATE);
    COMMIT;  -- ORA-04092
  END;
  ```
- **Correcto:**
  ```sql
  CREATE OR REPLACE TRIGGER trg_auditoria_ai
  AFTER INSERT ON pedidos
  FOR EACH ROW
  DECLARE
    PRAGMA AUTONOMOUS_TRANSACTION;
  BEGIN
    INSERT INTO log_auditoria VALUES (:NEW.id, SYSDATE);
    COMMIT;  -- correcto en transacción autónoma
  END;
  ```

### [STR-016] CREATE sin OR REPLACE

- **Severidad:** 🟠 Crítico | Tipo: Mala práctica
- **Descripción:** Usar `CREATE` sin `OR REPLACE` falla si el objeto ya existe (`ORA-00955: name is already used by an existing object`). En scripts de despliegue es obligatorio usar `CREATE OR REPLACE` para que el script sea idempotente y re-ejecutable.
- **Incorrecto:**
  ```sql
  CREATE PROCEDURE pkg_clientes.get_cliente(p_id IN NUMBER) IS
  BEGIN
    NULL;
  END;
  ```
- **Correcto:**
  ```sql
  CREATE OR REPLACE PROCEDURE get_cliente(p_id IN NUMBER) IS
  BEGIN
    NULL;
  END;
  ```

---

### 🟡 Mayor

### [STR-005] Múltiples RETURN en una función

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Múltiples puntos de salida dificultan seguir el flujo. Preferir una única variable de retorno asignada a lo largo de la función con un único RETURN al final.

### [STR-006] Variables declaradas y no usadas

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Las variables declaradas pero no usadas son ruido que confunde al lector. Activar `PLSQL_WARNINGS = 'ENABLE:ALL'` para detectarlas en tiempo de compilación.
- **Nota:** `ALTER SESSION SET PLSQL_WARNINGS = 'ENABLE:ALL'` activa todos los warnings del compilador PL/SQL.

### [STR-007] Magic numbers y strings sin constante nombrada

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Los números y strings literales en el código dificultan el mantenimiento. Un cambio de valor requiere buscar todas las ocurrencias. Las constantes nombradas se documentan solas y se modifican en un único lugar.
- **Incorrecto:**
  ```sql
  IF v_intentos > 3 THEN ...
  IF v_tipo = 'A' THEN ...
  ```
- **Correcto:**
  ```sql
  c_max_intentos CONSTANT NUMBER      := 3;
  c_tipo_activo  CONSTANT VARCHAR2(1) := 'A';

  IF v_intentos > c_max_intentos THEN ...
  IF v_tipo = c_tipo_activo THEN ...
  ```

### [STR-008] Código comentado en producción

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** El control de versiones (Git, SVN) preserva el historial de cambios. El código comentado es ruido que dificulta la lectura y confunde sobre si ese código sigue siendo relevante.

### [STR-017] Procedures o funciones definidos fuera de package

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Los procedures y funciones standalone dificultan la organización del código, no tienen spec/body separados y son más difíciles de gestionar en términos de privilegios y dependencias. Agrupar la lógica relacionada en packages.

### [STR-018] Funciones con parámetros OUT (usar procedures en su lugar)

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Las funciones con parámetros OUT son confusas porque el llamante no puede distinguir, al leer la llamada, qué argumentos son de entrada y cuáles de salida. Además, no pueden ser llamadas desde SQL. Si se necesitan múltiples valores de retorno, usar un procedure o devolver un record/objeto.
- **Incorrecto:**
  ```sql
  FUNCTION get_datos(p_id IN NUMBER, p_nombre OUT VARCHAR2) RETURN NUMBER IS
  BEGIN
    SELECT id, nombre INTO resultado, p_nombre FROM emp WHERE id = p_id;
    RETURN resultado;
  END;
  ```
- **Correcto:**
  ```sql
  PROCEDURE get_datos(p_id IN NUMBER, po_id OUT NUMBER, po_nombre OUT VARCHAR2) IS
  BEGIN
    SELECT id, nombre INTO po_id, po_nombre FROM emp WHERE id = p_id;
  END;
  ```

### [STR-019] Demasiados parámetros en un procedure o función

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Más de 7-8 parámetros es señal de que el subprograma hace demasiadas cosas o que los parámetros deberían agruparse en un record o tipo. Los subprogramas con muchos parámetros son difíciles de llamar correctamente y de mantener.

### [STR-020] RETURN en la sección de inicialización de un package body

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** La sección de inicialización de un package body (el BEGIN...END al final del body) se ejecuta una sola vez al cargar el package. Usar RETURN en esa sección detiene la inicialización prematuramente y puede dejar el package en estado inconsistente.
- **Incorrecto:**
  ```sql
  CREATE OR REPLACE PACKAGE BODY pkg_config AS
    -- declaraciones...
  BEGIN
    -- inicialización
    IF condicion THEN
      RETURN;  -- detiene la inicialización
    END IF;
    cargar_configuracion;
  END pkg_config;
  ```
- **Correcto:**
  ```sql
  CREATE OR REPLACE PACKAGE BODY pkg_config AS
  BEGIN
    IF NOT condicion THEN
      cargar_configuracion;
    END IF;
  END pkg_config;
  ```

### [STR-021] Variable shadowing — variable local oculta a una de scope superior

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Cuando una variable interna tiene el mismo nombre que una variable de un scope externo, la variable externa queda oculta. Esto causa confusión sobre qué variable se está modificando y puede introducir bugs difíciles de detectar.
- **Incorrecto:**
  ```sql
  DECLARE
    v_total NUMBER := 0;
  BEGIN
    DECLARE
      v_total NUMBER := 100;  -- oculta la v_total del scope externo
    BEGIN
      DBMS_OUTPUT.PUT_LINE(v_total);  -- muestra 100, no 0
    END;
    DBMS_OUTPUT.PUT_LINE(v_total);    -- muestra 0
  END;
  ```
- **Correcto:**
  ```sql
  DECLARE
    v_total        NUMBER := 0;
  BEGIN
    DECLARE
      v_subtotal   NUMBER := 100;  -- nombre diferente, sin confusión
    BEGIN
      DBMS_OUTPUT.PUT_LINE(v_subtotal);
    END;
    DBMS_OUTPUT.PUT_LINE(v_total);
  END;
  ```

### [STR-022] Complejidad ciclomática excesiva

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** La complejidad ciclomática mide el número de caminos independientes a través del código. Cada IF, ELSIF, WHEN, FOR, WHILE, LOOP suma 1. Una complejidad mayor de 10-15 indica que el subprograma debería descomponerse. Alta complejidad implica muchos casos a testear y mayor probabilidad de bugs.

### [STR-023] Trigger con múltiples cláusulas OF (demasiados eventos)

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Un trigger que reacciona a UPDATE OF col1, col2, col3... con muchas columnas dificulta entender qué evento exactamente disparó la lógica. Separar en triggers específicos por evento/columna o usar compound triggers.

---

### 🔵 Menor

### [STR-009] Ausencia de cabecera descriptiva en objetos públicos

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Packages, procedures y funciones públicos sin comentario de cabecera son difíciles de entender sin leer la implementación. Ver plantilla en `references/naming.md`.

### [STR-010] COMMIT o ROLLBACK dentro de un package de utilidad

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Los packages de utilidad (logging, configuración, validaciones) no deben gestionar transacciones de la aplicación. Los COMMIT/ROLLBACK pertenecen a la capa de orquestación. Excepción: transacciones autónomas (`PRAGMA AUTONOMOUS_TRANSACTION`) para logs de error.
