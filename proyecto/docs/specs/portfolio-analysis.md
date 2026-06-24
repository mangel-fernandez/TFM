# Spec: Análisis de cartera

## Contexto
El usuario necesita analizar una cartera de inversión: cargarla (CSV, JSON o manual), ver métricas de riesgo/retorno y entender su diversificación. No hay persistencia en MVP — la cartera existe solo durante la sesión.

## Requerimientos

- **R-001:** POST `/api/v1/portfolio/analyze` recibe lista de holdings y devuelve métricas calculadas
- **R-002:** Cada holding tiene: ticker, nombre (opcional), peso (%), cantidad (opcional), precio_compra (opcional)
- **R-003:** Métricas calculadas: Sharpe ratio (asumiendo rf=5%), volatilidad anualizada, máximo drawdown, retorno total del período, retorno anualizado
- **R-004:** Métricas de concentración: % del top holding, % top 3, índice Herfindahl-Hirschman (HHI)
- **R-005:** Lista de holdings con contribución individual al riesgo y retorno
- **R-006:** Portfolio inválido (vacío, ticker inválido) devuelve error descriptivo
- **R-007:** Frontend: formulario para añadir holdings manualmente (ticker + peso)
- **R-008:** Frontend: tabla de holdings con contribución y gráfico de torta (Recharts)
- **R-009:** Frontend: tarjeta de métricas agregadas (Sharpe, volatilidad, drawdown)

## Escenarios

### Escenario: R-001 — Análisis básico de cartera
**Dado** una cartera con 3 holdings (AAPL 50%, SPY 30%, BTC-USD 20%)
**Cuando** se llama POST `/api/v1/portfolio/analyze`
**Entonces** la respuesta incluye Sharpe ratio, volatilidad anualizada, máximo drawdown, retorno total y retorno anualizado
**Y** cada métrica es un número float

### Escenario: R-002 — Métricas de concentración
**Dado** una cartera con 3 holdings (AAPL 70%, SPY 20%, BTC-USD 10%)
**Cuando** se llama POST `/api/v1/portfolio/analyze`
**Entonces** la respuesta incluye top_holding_pct (70), top3_pct (100), hhi (> 0.5 indicando alta concentración)

### Escenario: R-003 — Holdings con contribución individual
**Dado** una cartera analizada con éxito
**Cuando** se obtienen los resultados
**Entonces** cada holding incluye: ticker, nombre, peso, contribución_riesgo, contribución_retorno

### Escenario: R-004 — Portfolio vacío
**Dado** una cartera sin holdings
**Cuando** se llama POST `/api/v1/portfolio/analyze` con lista vacía
**Entonces** la respuesta es 422 con detalle "La cartera debe contener al menos un activo"

### Escenario: R-005 — Ticker inválido en portfolio
**Dado** una cartera con ticker "ZZZZNOEXISTE"
**Cuando** se llama POST `/api/v1/portfolio/analyze`
**Entonces** la respuesta es 400
**Y** el detalle indica qué ticker no es válido

### Escenario: R-006 — Frontend: formulario de entrada
**Dado** un usuario en `/portfolio`
**Cuando** la página carga
**Entonces** se muestra un formulario para añadir holdings (input ticker + input peso %)
**Y** un botón "Añadir" y un botón "Analizar"

### Escenario: R-007 — Frontend: tabla y gráfico
**Dado** un usuario que ha analizado una cartera
**Cuando** se muestran los resultados
**Entonces** se muestra una tabla con ticker, nombre, peso, contribución riesgo y contribución retorno
**Y** un gráfico de torta (Recharts PieChart) con la asignación por ticker

### Escenario: R-008 — Frontend: tarjeta de métricas
**Dado** un usuario que ha analizado una cartera
**Cuando** se muestran los resultados
**Entonces** se muestra una tarjeta con Sharpe ratio, volatilidad, máximo drawdown, retorno anualizado

## Casos límite considerados
- Pesos que no suman 100% (normalizar automáticamente)
- Ticker repetido (sumar pesos)
- Período de análisis insuficiente para calcular métricas (< 30 días de historia)
- Portfolio con un solo activo (concentración máxima)

## Fuera de alcance
- Persistencia de carteras en BD
- Optimización de cartera (Markowitz)
- Recomendaciones de rebalanceo
- Carteras con múltiples monedas
