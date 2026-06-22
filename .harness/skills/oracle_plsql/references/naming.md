# Referencia: Nomenclatura y Convenciones PL/SQL

## Prefijos estándar de variables

| Ámbito | Prefijo | Ejemplo |
|--------|---------|---------|
| Parámetro IN | `p_` | `p_cliente_id` |
| Parámetro OUT / IN OUT | `p_` o `po_` | `po_resultado` |
| Variable local | `v_` o `l_` | `v_total`, `l_nombre` |
| Variable global de package | `g_` | `g_usuario_activo` |
| Constante | `c_` o `k_` | `c_max_intentos` |
| Cursor | `c_` | `c_pedidos` |
| Tipo (TYPE) | `t_` | `t_pedido_rec` |
| Record | `r_` | `r_cliente` |
| Excepción | `e_` | `e_saldo_insuficiente` |
| Boolean | `b_` o `is_`/`has_` | `b_activo`, `is_valido` |

## Nomenclatura de objetos de base de datos

| Objeto | Convención | Ejemplo |
|--------|-----------|---------|
| Package | `pkg_<dominio>` | `pkg_clientes`, `pkg_facturacion` |
| Procedure | verbo + sustantivo | `procesar_pedido`, `actualizar_estado` |
| Function | sustantivo o `get_`+sustantivo | `get_saldo_cliente`, `calcular_iva` |
| Trigger | `trg_<tabla>_<evento>` | `trg_pedidos_biu`, `trg_clientes_ad` |
| Tabla temporal | `tmp_` o `t_` | `tmp_calculo_comisiones` |
| Secuencia | `seq_<tabla>` | `seq_pedidos` |
| Índice | `idx_<tabla>_<columnas>` | `idx_pedidos_fecha_cliente` |

## Reglas de nomenclatura de constraints

### [NOM-001] Constraints sin convención de nomenclatura

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Las constraints sin nombre reciben un nombre generado por Oracle (ej. `SYS_C0012345`). Esto hace imposible identificar la constraint en mensajes de error y dificulta el mantenimiento del schema. Siempre nombrar las constraints siguiendo una convención.

| Tipo de constraint | Prefijo recomendado | Ejemplo |
|-------------------|--------------------|----|
| PRIMARY KEY | `pk_` | `pk_pedidos` |
| FOREIGN KEY | `fk_` | `fk_pedidos_clientes` |
| UNIQUE | `uk_` | `uk_clientes_email` |
| CHECK | `ck_` | `ck_pedidos_estado` |
| NOT NULL | `nn_` | `nn_clientes_nombre` (opcional) |

- **Incorrecto:**
  ```sql
  CREATE TABLE pedidos (
    id      NUMBER PRIMARY KEY,          -- nombre generado: SYS_C0012345
    estado  VARCHAR2(10) CHECK (estado IN ('A','I','P'))  -- nombre generado
  );
  ```
- **Correcto:**
  ```sql
  CREATE TABLE pedidos (
    id      NUMBER        CONSTRAINT pk_pedidos PRIMARY KEY,
    estado  VARCHAR2(10)  CONSTRAINT ck_pedidos_estado CHECK (estado IN ('A','I','P'))
  );
  ```

## Reglas de formato

```
- Keywords SQL en MAYÚSCULAS: SELECT, FROM, WHERE, AND, OR, NOT, NULL...
- Identificadores de aplicación en minúsculas_con_guiones: cliente_id, fecha_pedido
- Longitud máxima de línea: 120 caracteres
- Indentación: 2 o 4 espacios (nunca tabs), consistente en todo el proyecto
- Una instrucción por línea
- Coma al inicio de línea en listas largas (facilita comentar/descomentar)
```

### [NOM-002] Alias de columna sin AS

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Aunque Oracle permite definir alias sin la palabra reservada AS, omitirla reduce la legibilidad. El uso de AS hace explícita la intención de crear un alias y diferencia el alias del nombre de columna.
- **Incorrecto:**
  ```sql
  SELECT c.id cliente_id, c.nombre nombre_cliente, COUNT(*) total_pedidos
    FROM clientes c JOIN pedidos p ON p.cliente_id = c.id
   GROUP BY c.id, c.nombre;
  ```
- **Correcto:**
  ```sql
  SELECT c.id       AS cliente_id,
         c.nombre   AS nombre_cliente,
         COUNT(*)   AS total_pedidos
    FROM clientes c
    JOIN pedidos p ON p.cliente_id = c.id
   GROUP BY c.id, c.nombre;
  ```

### [NOM-003] ORDER BY con número de columna en vez de nombre

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** Usar números de posición en ORDER BY (ej. `ORDER BY 1, 3`) hace el código frágil ante cambios en la lista SELECT. Si se reordena o añade una columna, el ORDER BY cambia de significado sin ningún aviso.
- **Incorrecto:**
  ```sql
  SELECT id, nombre, fecha_alta
    FROM clientes
   ORDER BY 3 DESC, 2;  -- si se añade una columna entre fecha_alta y nombre, el orden cambia
  ```
- **Correcto:**
  ```sql
  SELECT id, nombre, fecha_alta
    FROM clientes
   ORDER BY fecha_alta DESC, nombre;
  ```

## Cabecera estándar de package/procedure

```sql
/**
 * Nombre    : pkg_facturacion
 * Propósito : Gestión del proceso de facturación mensual
 * Autor     : [nombre]
 * Fecha     : YYYY-MM-DD
 * Versión   : 1.0
 *
 * Historial de cambios:
 *   YYYY-MM-DD | [autor] | [descripción del cambio]
 *
 * Dependencias:
 *   - pkg_clientes (get_datos_cliente)
 *   - tabla: facturas, lineas_factura
 */
```

## Reglas de colisión parámetro/columna

El problema más común y silencioso en PL/SQL: un parámetro con el mismo
nombre que una columna hace que Oracle interprete ambiguamente la condición.

```sql
-- MAL: p_id sin prefijo colisiona con la columna id
PROCEDURE get_cliente(id IN NUMBER) IS
  v_nombre VARCHAR2(100);
BEGIN
  -- Oracle evalúa la columna primero en algunos contextos → bug silencioso
  SELECT nombre INTO v_nombre FROM clientes WHERE id = id;
END;

-- BIEN: prefijo p_ elimina la ambigüedad
PROCEDURE get_cliente(p_id IN NUMBER) IS
  v_nombre VARCHAR2(100);
BEGIN
  SELECT nombre INTO v_nombre FROM clientes WHERE id = p_id;
END;
```
