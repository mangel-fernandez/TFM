# SKILL: preparación y verificación de deploy

## Cuándo usar esta skill

Se activa cuando:
- El humano pide desplegar o preparar un release.
- Se completa un pipeline y el siguiente paso es llevarlo a un entorno.

**Nunca se ejecuta un deploy a producción sin confirmación explícita del humano.**

## Prerequisitos

- `proyecto/stack-tecnico.md` documenta el mecanismo de deploy.
- Tests en verde (usa `run-tests.md` si no se ha hecho).
- Variables de entorno de destino confirmadas.

## Pasos de ejecución

1. Confirma con el humano: ¿qué entorno? No lo asumas.
2. Verifica que los tests pasan.
3. Si toca áreas sensibles, confirma que se pasó por `security-auditor.md`.
4. Comprueba que no hay secrets hardcodeados.
5. Ejecuta el comando/pipeline de deploy según `stack-tecnico.md`.
6. Verifica health-check post-deploy si es posible.

## Salida esperada

Confirmación de: entorno destino, estado de tests, resultado del deploy.

## Manejo de errores

- **Tests en rojo:** bloquea el deploy.
- **Mecanismo de deploy ausente en stack-tecnico.md:** pregunta, no improvises.
- **Fallo durante deploy:** reporta log completo, no reintentes sin confirmación.
