# SKILL: ci_cd_setup — configurar integración/despliegue continuo

## Cuándo usar esta skill

El **Orquestador** (o `tech-analyst.md` como apoyo) la ejecuta:
- Al iniciar un nuevo proyecto, tras GATE 0 y antes de Fase A.
- Cuando el humano pide automatizar tests, lint o deploy.
- Cuando se añade un nuevo servicio o comando al `stack-tecnico.md` §2 que requiere CI.

**No usar cuando:**
- El proyecto ya tiene CI/CD funcional y no hay cambios en el stack.
- Es una feature pequeña que no modifica la cadena de herramientas.

## Prerequisitos

- `proyecto/stack-tecnico.md` completo con §2 (comandos install, test, lint, build).
- Repositorio Git remoto configurado (GitHub, GitLab, etc.).
- Plataforma CI/CD elegida (GitHub Actions recomendada para repos en GitHub).

## Relación con el pipeline SDD+TDD

Esta skill es **pre-Fase A** (o bajo demanda). No sustituye ningún paso del pipeline; lo complementa automatizando la verificación de `stack-tecnico.md` §2 en cada push.

## Pasos de ejecución

### Paso 1: Leer el stack

1. Lee `proyecto/stack-tecnico.md` §2 (Comandos esenciales).
2. Extrae: lenguaje, framework, comando install, test, lint, build.
3. Identifica servicios externos (BD, API keys, variables de entorno).

### Paso 2: Diseñar el pipeline CI

Para cada evento (push a master, PR, tag), definir:

| Evento | Acciones | Servicios |
|---|---|---|
| push a cualquier rama | lint + test | — |
| push a `master` / `main` | lint + test + build | — |
| PR hacia `master` / `main` | lint + test + build | — |
| tag `v*` | lint + test + build + deploy | + servicios externos |

### Paso 3: Generar configuración

Para GitHub Actions, crear `.github/workflows/ci.yml`:

1. **Trigger:** on push, pull_request a rama principal.
2. **Jobs:**
   - `lint`: ejecuta linters de backend y frontend según `stack-tecnico.md` §2.
   - `test`: ejecuta tests de backend y frontend.
   - `build`: compila/build frontend, verifica que backend arranca.
3. **Servicios:** levantar PostgreSQL (o Supabase local) si los tests lo requieren.
4. **Variables de entorno:** usar GitHub Secrets para API keys, no hardcodear.
5. **Matriz:** si el proyecto soporta múltiples versiones (ej. Python 3.11 + 3.12), usar matrix strategy.

### Paso 4: Configurar secrets

Identificar qué variables necesita el pipeline:

| Secret | De dónde viene | Quién lo provee |
|---|---|---|
| `ANTHROPIC_API_KEY` | stack-tecnico.md / humano | Humano en GitHub Secrets |
| `SUPABASE_URL` | stack-tecnico.md / proyecto | Humano |
| `SUPABASE_KEY` | stack-tecnico.md / proyecto | Humano |

### Paso 5: Validar

1. Ejecutar lint + test + build localmente.
2. Hacer push del workflow a la rama.
3. Verificar que GitHub Actions ejecuta todos los jobs correctamente.
4. Si falla: diagnosticar (comando incorrecto, servicio no disponible, falta secret).

### Paso 6: Diseñar CD (despliegue continuo)

Solo si el humano lo solicita. Opciones por plataforma:

| Plataforma | Estrategia CD |
|---|---|
| Render | Webhook + push a rama deploy → Render auto-deploy |
| Vercel | Integración nativa con GitHub → push a `master` deploy automático |
| Docker Hub | GitHub Action build + push image + SSH deploy |
| Servidor propio | GitHub Action con SSH + rsync/docker-compose |

## Salida esperada

- `.github/workflows/ci.yml` — pipeline CI funcional.
- (Opcional) `.github/workflows/deploy.yml` — pipeline CD.
- Secrets documentados en `stack-tecnico.md` §2 (marcados como secretos, sin valores).

## Manejo de errores

| Situación | Acción |
|---|---|
| Comando `test` falla en CI pero pasa local | Revisar diferencias de entorno (BD, vars, rutas). Documentar en stack-tecnico. |
| Plataforma CI/CD no es GitHub Actions | Adaptar a GitLab CI, Jenkins, etc. — misma lógica, sintaxis diferente. |
| El humano no tiene acceso a GitHub Secrets | Documentar qué secrets crear y cómo. Dejar workflow comentado hasta que estén listos. |
| Proyecto no tiene tests aún | Generar CI solo con lint + build. Añadir test cuando existan. |
