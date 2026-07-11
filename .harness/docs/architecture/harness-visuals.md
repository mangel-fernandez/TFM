# Esquemas Visuales del Harness Engineering

A continuación se presentan los diagramas de arquitectura actualizados, exportados desde los documentos base tras la migración al modelo de TDD Unificado (Unified TDD Block).

## 1. Póster Principal - Orquestación General
Esta representación abstrae las capas macro, el rol principal de cada subagente dentro de la "colmena" y ofrece una vista de pájaro de las rutas disponibles y las Skills empleadas.

![Infografía Principal - Capas, 13 Agentes y Pipeline Resumido](./harness-agentes-infografia.png)

***

## 2. Diagrama de Flujos Lógicos - TDD y Gates
Este es el mapa de bifurcación lógico que dictamina las decisiones de parada, saltos o delegación a los Gates humanos, desde la petición hasta el archivado en el codebase.

![Diagrama de Flujo Lógico](./harness-agentes-flujos.png)
