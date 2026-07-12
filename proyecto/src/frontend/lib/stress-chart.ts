import type { StressResultOut } from "./api"

export interface StressChartPoint {
  date: string
  [key: string]: number | string
}

/**
 * Construye los puntos del gráfico de impacto histórico + proyección de
 * stress test (StressTestTab). `portfolioLabel` es la MISMA cadena que el
 * `<Line dataKey>` de la cartera en el render — si no coincide exactamente,
 * Recharts no encuentra la propiedad en ningún punto y la serie histórica
 * completa queda invisible sin ningún error (bug reportado 2026-07-12: el
 * punto se construía con la clave "Cartera" hardcodeada mientras el <Line>
 * leía t("chart_portfolio"), que en inglés vale "Portfolio" y nunca
 * coincidía — el usuario solo veía el tramo final del escenario).
 */
export function buildStressChartData(
  results: StressResultOut[],
  portfolioLabel: string,
  simulationLabel: string,
): StressChartPoint[] {
  const baseHistory = (results.length > 0 && results[0].historical_series) || []

  const chartData: StressChartPoint[] = baseHistory.map((h, i) => {
    const isLast = i === baseHistory.length - 1
    const point: StressChartPoint = {
      date: h.date?.substring(5) ?? h.date,
      [portfolioLabel]: h.value,
    }
    if (isLast) {
      results.forEach((r) => { point[r.scenario] = r.current_value })
    }
    return point
  })

  if (baseHistory.length > 0) {
    const proj: StressChartPoint = { date: simulationLabel }
    results.forEach((r) => { proj[r.scenario] = r.stressed_value })
    chartData.push(proj)
  }

  return chartData
}
