# Spec: Generación de informes

## Contexto
Generar informes descargables en PDF con métricas de cartera o detalle de activo. Incluye tabla de holdings, métricas clave y resumen ejecutivo.

## Requerimientos

- **R-001:** Endpoint `GET /api/v1/reports/portfolio?holdings=AAPL:50,MSFT:30,GOOGL:20` que genera PDF con análisis de cartera
- **R-002:** Endpoint `GET /api/v1/reports/asset/{ticker}` que genera PDF con detalle del activo
- **R-003:** El PDF incluye: título, fecha, tabla de métricas, tabla de holdings (portfolio) o detalle (asset)
- **R-004:** Frontend: botón "Descargar informe PDF" en página de cartera y detalle de activo
- **R-005:** Respuesta con Content-Type `application/pdf` y Content-Disposition `attachment`

## Escenarios

### Escenario: R-001 — Informe de cartera
**Dado** un usuario en `/portfolio`
**Cuando** hace clic en "Descargar informe PDF"
**Entonces** se descarga un PDF con nombre `informe-cartera-{fecha}.pdf`
**Y** contiene Sharpe, volatilidad, drawdown, HHI, y tabla de holdings

### Escenario: R-002 — Informe de activo
**Dado** un usuario en `/asset/AAPL`
**Cuando** hace clic en "Descargar informe PDF"
**Entonces** se descarga un PDF con nombre `informe-AAPL-{fecha}.pdf`
**Y** contiene precio, variación, sector, market cap, P/E, noticias

### Escenario: R-005 — Tipo de contenido
**Dado** una solicitud de generación de informe
**Cuando** se descarga el PDF
**Entonces** el Content-Type es `application/pdf`
**Y** el Content-Disposition es `attachment; filename="informe-...pdf"`

## Consideraciones
- Usar `fpdf2` para generación de PDF (pure Python, sin dependencias de sistema)
- Los datos se obtienen en tiempo real de yfinance
- Sin almacenamiento en servidor (PDF generado en memoria y servido al cliente)

## Fuera de alcance
- Informes programados
- Gráficos embebidos en PDF
- Personalización de plantilla
