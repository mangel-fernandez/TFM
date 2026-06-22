# Referencia: Seguridad en PL/SQL

## Reglas por severidad

### 🔴 Bloqueante

### [SEC-001] SQL Injection via concatenación directa de input

- **Severidad:** 🔴 Bloqueante | Tipo: Vulnerabilidad
- **Descripción:** El riesgo más grave en PL/SQL dinámico. Cualquier input externo concatenado directamente en SQL dinámico permite a un atacante inyectar SQL arbitrario y ejecutarlo con los privilegios del schema propietario del package.
- **Incorrecto:**
  ```sql
  PROCEDURE buscar_cliente(p_nombre IN VARCHAR2) IS
    v_sql VARCHAR2(500);
  BEGIN
    v_sql := 'SELECT * FROM clientes WHERE nombre = ''' || p_nombre || '''';
    -- Un atacante puede pasar: ' OR '1'='1
    EXECUTE IMMEDIATE v_sql;
  END;
  ```
- **Correcto:**
  ```sql
  PROCEDURE buscar_cliente(p_nombre IN VARCHAR2) IS
  BEGIN
    EXECUTE IMMEDIATE
      'SELECT * FROM clientes WHERE nombre = :1'
      USING p_nombre;
  END;
  ```

### [SEC-002] EXECUTE IMMEDIATE sin USING (bind variables)

- **Severidad:** 🔴 Bloqueante | Tipo: Vulnerabilidad
- **Descripción:** Toda llamada a EXECUTE IMMEDIATE con parámetros variables debe usar USING para bind variables. Sin bind variables: riesgo de SQL injection, no se reutiliza el cursor en la shared pool y el rendimiento se degrada por hard parsing repetido.

### [SEC-003] Credenciales hardcodeadas en el código fuente

- **Severidad:** 🔴 Bloqueante | Tipo: Vulnerabilidad
- **Descripción:** Passwords, tokens, claves API o cualquier credencial escrita directamente en el código fuente se expone a cualquiera que tenga acceso al repositorio o a la base de datos. Usar Oracle Wallet, tablas cifradas de configuración o parámetros de sesión seguros.
- **Incorrecto:**
  ```sql
  v_password := 'Admin1234!';
  DBMS_LDAP.simple_bind_s(v_session, 'cn=app', 'Admin1234!');
  ```
- **Correcto:**
  ```sql
  v_password := pkg_config.get_secret('LDAP_PASSWORD');
  DBMS_LDAP.simple_bind_s(v_session, 'cn=app', v_password);
  ```

---

### 🟠 Crítico

### [SEC-004] DBMS_SQL sin validación de entrada

- **Severidad:** 🟠 Crítico | Tipo: Punto crítico de seguridad
- **Descripción:** Si se usa DBMS_SQL en lugar de EXECUTE IMMEDIATE (normalmente para queries dinámicas muy complejas), la validación de input es aún más crítica porque la API es más flexible y permite construir queries por partes.

### [SEC-005] AUTHID CURRENT_USER sin documentación justificada

- **Severidad:** 🟠 Crítico | Tipo: Punto crítico de seguridad
- **Descripción:** `AUTHID CURRENT_USER` hace que el package se ejecute con los privilegios del llamante, no del owner. Esto puede ser intencional en arquitecturas multi-tenant, pero es un riesgo si el llamante tiene más privilegios de lo esperado. Documentar explícitamente la razón.

### [SEC-006] GRANT excesivo (GRANT ALL) desde código PL/SQL

- **Severidad:** 🟠 Crítico | Tipo: Vulnerabilidad
- **Descripción:** `GRANT ALL` otorga todos los privilegios disponibles sobre un objeto. Es prácticamente siempre excesivo y viola el principio de privilegio mínimo. Especificar solo los privilegios necesarios (SELECT, INSERT, etc.).
- **Incorrecto:**
  ```sql
  EXECUTE IMMEDIATE 'GRANT ALL ON ' || v_tabla || ' TO PUBLIC';
  ```
- **Correcto:**
  ```sql
  EXECUTE IMMEDIATE 'GRANT SELECT ON ' || v_tabla || ' TO ' || v_usuario;
  ```

### [SEC-007] Información sensible expuesta en mensajes de error al usuario

- **Severidad:** 🟠 Crítico | Tipo: Vulnerabilidad
- **Descripción:** Los mensajes de error que contienen nombres de tablas internas, estrutura del schema, stack traces o códigos de error Oracle revelan información útil para un atacante. El usuario debe recibir un mensaje genérico; el detalle va al log interno.
- **Incorrecto:**
  ```sql
  RAISE_APPLICATION_ERROR(-20001, 'ORA-00942: table CLIENTES_INTERNOS does not exist');
  ```
- **Correcto:**
  ```sql
  log_error(SQLCODE, SQLERRM, DBMS_UTILITY.FORMAT_ERROR_BACKTRACE);
  RAISE_APPLICATION_ERROR(-20001, 'Error al procesar la solicitud. Contacte al administrador.');
  ```

### [SEC-012] Algoritmos criptográficos débiles — DES / 3DES

- **Severidad:** 🟠 Crítico | Tipo: Vulnerabilidad
- **Descripción:** DES (56 bits) y 3DES (112 bits efectivos) son algoritmos de cifrado simétrico considerados inseguros. DES puede romperse en horas con hardware moderno. Migrar a AES-256 (`DBMS_CRYPTO.ENCRYPT_AES256`).
- **Incorrecto:**
  ```sql
  v_cifrado := DBMS_CRYPTO.Encrypt(
    src => v_datos,
    typ => DBMS_CRYPTO.ENCRYPT_DES + DBMS_CRYPTO.CHAIN_CBC + DBMS_CRYPTO.PAD_PKCS5,
    key => v_clave
  );
  ```
- **Correcto:**
  ```sql
  v_cifrado := DBMS_CRYPTO.Encrypt(
    src => v_datos,
    typ => DBMS_CRYPTO.ENCRYPT_AES256 + DBMS_CRYPTO.CHAIN_CBC + DBMS_CRYPTO.PAD_PKCS5,
    key => v_clave
  );
  ```

### [SEC-013] SHA-1 o MD5 para hashing de datos sensibles

- **Severidad:** 🟠 Crítico | Tipo: Vulnerabilidad
- **Descripción:** SHA-1 y MD5 son vulnerables a colisiones y no son seguros para proteger datos sensibles como contraseñas o huellas digitales de documentos. Usar SHA-256 o SHA-512 (`DBMS_CRYPTO.HASH_SH256`, `HASH_SH512`).
- **Incorrecto:**
  ```sql
  v_hash := DBMS_CRYPTO.Hash(v_datos, DBMS_CRYPTO.HASH_MD5);
  v_hash := DBMS_CRYPTO.Hash(v_datos, DBMS_CRYPTO.HASH_SH1);
  ```
- **Correcto:**
  ```sql
  v_hash := DBMS_CRYPTO.Hash(v_datos, DBMS_CRYPTO.HASH_SH256);
  ```

### [SEC-014] Cifrado simétrico débil — RC4 / Blowfish

- **Severidad:** 🟠 Crítico | Tipo: Vulnerabilidad
- **Descripción:** RC4 tiene vulnerabilidades conocidas de sesgo en el keystream y Blowfish tiene limitaciones de tamaño de bloque (64 bits). Ambos son inadecuados para datos en reposo o en tránsito. Usar AES-256.

### [SEC-015] Funciones peligrosas del esquema SYS sin restricciones

- **Severidad:** 🟠 Crítico | Tipo: Vulnerabilidad
- **Descripción:** Algunas funciones del esquema SYS pueden usarse para ejecutar SQL como otro usuario (`DBMS_SYS_SQL.PARSE_AS_USER`), cambiar contraseñas de sistema, o ejecutar comandos del sistema operativo. Su uso debe estar justificado, auditado y restringido por ACL.
- **Incorrecto:**
  ```sql
  c := SYS.DBMS_SYS_SQL.OPEN_CURSOR();
  SYS.DBMS_SYS_SQL.PARSE_AS_USER(c, sqltext, DBMS_SQL.NATIVE, UID);
  ```
- **Correcto:**
  ```sql
  -- Evitar el uso de SYS.DBMS_SYS_SQL.PARSE_AS_USER.
  -- Si se necesita ejecutar como otro usuario, usar AUTHID CURRENT_USER
  -- con control explícito de privilegios y auditoría.
  ```

---

### 🟡 Mayor

### [SEC-008] UTL_FILE, UTL_HTTP, UTL_TCP sin validación del destino

- **Severidad:** 🟡 Mayor | Tipo: Punto crítico de seguridad
- **Descripción:** Estos packages permiten I/O externo (ficheros, HTTP, TCP). Si el destino (path, URL, host) proviene de input del usuario sin validación, un atacante puede redirigir las operaciones a destinos maliciosos o leer ficheros del servidor.

### [SEC-009] Falta de validación de parámetros en procedures públicos

- **Severidad:** 🟡 Mayor | Tipo: Mala práctica
- **Descripción:** Todo procedure o function en el package spec (API pública) debe validar sus inputs antes de procesarlos: longitudes, rangos, valores permitidos y valores NULL.
- **Correcto:**
  ```sql
  PROCEDURE procesar_pedido(p_id IN NUMBER, p_tipo IN VARCHAR2) IS
  BEGIN
    IF p_id IS NULL OR p_id <= 0 THEN
      RAISE_APPLICATION_ERROR(-20010, 'ID de pedido inválido: ' || p_id);
    END IF;
    IF p_tipo NOT IN ('NORMAL', 'URGENTE', 'ESPECIAL') THEN
      RAISE_APPLICATION_ERROR(-20011, 'Tipo no reconocido: ' || p_tipo);
    END IF;
  END;
  ```

### [SEC-010] Tablas de auditoría modificables por la propia aplicación

- **Severidad:** 🟡 Mayor | Tipo: Punto crítico de seguridad
- **Descripción:** Si la aplicación puede borrar o modificar sus propios registros de auditoría, la auditoría no tiene valor forense. Usar tablas INSERT-only con trigger que impida UPDATE/DELETE, o Oracle Audit Vault.

---

### 🔵 Menor

### [SEC-011] Comentarios con TODOs de seguridad sin resolver

- **Severidad:** 🔵 Menor | Tipo: Mala práctica
- **Descripción:** `-- TODO: validar este input` en código de producción indica que hay un problema de seguridad conocido pero no resuelto. Debe documentarse como hallazgo y resolverse antes del despliegue.

---

## Lista de verificación rápida de seguridad

```
□ Todo EXECUTE IMMEDIATE con datos variables usa USING (bind variables)
□ No hay concatenación directa de parámetros en SQL dinámico
□ No hay credenciales hardcodeadas
□ Los mensajes de error al usuario no exponen detalles internos
□ Los procedures públicos validan todos sus parámetros de entrada
□ Los GRANTs son de privilegio mínimo (SELECT, INSERT...) no ALL
□ AUTHID CURRENT_USER está documentado y justificado si se usa
□ No se usan DES, 3DES, MD5, SHA-1, RC4 ni Blowfish para datos sensibles
□ No se llama a SYS.DBMS_SYS_SQL sin justificación y auditoría
□ UTL_FILE, UTL_HTTP, UTL_TCP validan el destino antes de usarlo
```
