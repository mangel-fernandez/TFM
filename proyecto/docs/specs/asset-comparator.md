# Spec: Comparador de activos

## Contexto
Comparativa lado a lado de 2-4 activos con métricas clave y gráfico de rendimiento histórico superpuesto.

## Requerimientos

- **R-001:** Endpoint `GET /api/v1/compare?tickers=AAPL,MSFT,GOOGL&period=1y` que devuelve detalles e historiales de todos los tickers
- **R-002:** Frontend: página `/compare` con selector de tickers y botón "Comparar"
- **R-003:** Tabla comparativa con precio, variación, market cap, P/E, sector
- **R-004:** Gráfico Recharts con líneas superpuestas del rendimiento normalizado (base 100)
- **R-005:** Layout responsive: tabla arriba, gráfico abajo

## Escenarios

### Escenario: R-001 — API comparativa
**Dado** 3 tickers (AAPL, MSFT, GOOGL)
**Cuando** se consulta el endpoint de comparación
**Entonces** devuelve detalles y arrays de historial para cada ticker

### Escenario: R-002/R-003 — Frontend
**Dado** un usuario en `/compare`
**Cuando** añade tickers y hace clic en "Comparar"
**Entonces** se muestra tabla con métricas de cada activo
**Y** un gráfico de líneas con rendimiento normalizado

## Fuera de alcance
- Comparación de carteras
- Exportación de comparativa
