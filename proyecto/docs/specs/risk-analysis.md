# Spec: Análisis de riesgos

## Contexto
Análisis avanzado de riesgos de cartera: concentración, correlación entre activos, exposición sectorial y resumen en lenguaje natural.

## Requerimientos

- **R-001:** Endpoint `POST /api/v1/risk/analyze` que recibe holdings y devuelve métricas de riesgo
- **R-002:** Concentración: HHI, top holding %, top 3 %, sector exposure
- **R-003:** Matriz de correlación entre activos
- **R-004:** Desglose de exposición por sector
- **R-005:** Frontend: página `/risk` con formulario de holdings y visualización
- **R-006:** Resumen de riesgos en texto plano (sin LLM)

## Escenarios

### Escenario: R-001/R-002 — Concentración
**Dado** una cartera con AAPL 50%, MSFT 30%, GOOGL 20%
**Cuando** se consulta el análisis
**Entonces** se muestran HHI, top holding %, top 3 %

### Escenario: R-003 — Correlación
**Dado** una cartera con 3+ activos
**Cuando** se consulta el análisis
**Entonces** se devuelve matriz de correlación visualizable

### Escenario: R-004 — Sectores
**Dado** una cartera con activos de distintos sectores
**Cuando** se consulta el análisis
**Entonces** se devuelve desglose por sector con peso total

### Escenario: R-005 — Frontend
**Dado** un usuario en `/risk`
**Cuando** introduce holdings y hace clic en "Analizar"
**Entonces** ve matriz de correlación, exposición sectorial y resumen

## Fuera de alcance
- Resumen con LLM (sin Claude para mantener rápido)
- Recomendaciones de rebalanceo
