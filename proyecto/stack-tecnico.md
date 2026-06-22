# Stack técnico — {NOMBRE_PROYECTO}

> Plantilla canónica: `.harness/templates/proyecto/stack-tecnico.md.template`
> **Fichero obligatorio.** Todo proyecto bajo esta estructura debe tener este fichero completo antes de que cualquier subagente empiece a trabajar.

---

## 1. Stack técnico

| Capa | Tecnología | Versión | Notas |
|---|---|---|---|
| Lenguaje principal | | | |
| Lenguaje(s) secundario(s) | | | |
| Framework principal | | | |
| **Framework de testing** | | | **Crítico** — lo usan `qa-engineer.md` y `tester.md` directamente |
| Base de datos | | | |
| Cache / cola de mensajes | | | |
| Frontend (si aplica) | | | |
| Infraestructura / hosting | | | |
| CI/CD | | | |
| Gestor de paquetes | | | |

## 2. Comandos esenciales

*Deben funcionar tal cual desde la raíz de `proyecto/`.*

| Acción | Comando |
|---|---|
| Instalar dependencias | |
| Ejecutar en local | |
| Ejecutar tests | |
| Ejecutar tests de un único fichero | |
| Verificar proyecto (estructura + tests) | `.\infra\verify.ps1` o `./infra/verify.sh` |
| Smoke bootstrap (validación runtime) | `.\infra\smoke_bootstrap.ps1` o `./infra/smoke_bootstrap.sh` |
| Linter | |
| Formateador | |
| Build de producción | |
| Comprobar tipos (si aplica) | |
| **Escaneo secretos (Tanda B)** | `N/A` — definir en GATE 0 (ej. secretlint, gitleaks) |
| **Audit dependencias (Tanda B)** | `N/A` — definir en GATE 0 (ej. npm audit, pip audit) |
| **Análisis estático SAST (Tanda B)** | `N/A` — definir en GATE 0 o omitir |

---

## 3. Convenciones de código

### Nombrado
*Ficheros, variables, funciones, clases, componentes. ¿camelCase, snake_case, PascalCase?*

### Estructura de carpetas
*Cómo se organiza `src/`. ¿MVC, hexagonal, feature-based?*

### Estilo de tests
*¿Dónde viven los tests? ¿Convención de nombrado?*

### Manejo de errores
*¿Excepciones, result types, códigos de error?*

### Otras convenciones específicas

### Test utilities
*Fixtures, factories, mocks, helpers reutilizables para tests. Ubicación y modo de uso.*

---

## 4. Estado actual

**Fase:** *exploración / MVP / producción / mantenimiento*

**Funcionando:**
-

**En progreso:**
-

**Pendiente / backlog conocido:**
-

**Deuda técnica conocida:**
-

---

## 5. Restricciones

| Restricción | Razón |
|---|---|

---

## 6. Glosario de dominio

| Término | Definición |
|---|---|

---

## 7. Checklist de completitud

- [ ] Los comandos de la sección 2 se han probado y funcionan
- [ ] Comandos **Tanda B** §2 definidos o marcados `N/A` con justificación
- [ ] Las convenciones de nombrado están claras
- [ ] El estado actual refleja la realidad, no el plan
- [ ] Las restricciones incluyen el "por qué"
- [ ] El glosario cubre términos que un agente nuevo no podría adivinar

---

*Última actualización: {FECHA}*
*Responsable: {NOMBRE}*
