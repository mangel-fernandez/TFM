import { describe, it, expect } from "vitest"
import { buildStressChartData } from "@/lib/stress-chart"
import type { StressResultOut } from "@/lib/api"

const HISTORY = [
  { date: "2026-05-28", value: 100_000 },
  { date: "2026-06-01", value: 101_500 },
  { date: "2026-06-02", value: 99_800 },
]

function makeResult(overrides: Partial<StressResultOut> = {}): StressResultOut {
  return {
    scenario: "Cisne Negro Tecnológico",
    shock_pct: -20,
    portfolio_impact_pct: -20.59,
    current_value: 99_800,
    stressed_value: 79_240,
    impact_value: -20_560,
    historical_series: HISTORY,
    per_asset: [],
    ...overrides,
  }
}

describe("buildStressChartData (bug reportado 2026-07-12: línea histórica invisible)", () => {
  it("rellena la clave de la cartera en TODOS los puntos históricos, no solo el último", () => {
    const results = [makeResult()]
    const data = buildStressChartData(results, "Portfolio", "Simulation")

    // 3 puntos históricos + 1 de simulación
    expect(data).toHaveLength(4)

    // Antes del fix, "Cartera" estaba hardcodeado aquí mientras el <Line>
    // leía la etiqueta traducida ("Portfolio" en inglés) — sin coincidir,
    // Recharts no encontraba la propiedad y la serie entera quedaba vacía.
    for (let i = 0; i < HISTORY.length; i++) {
      expect(data[i]["Portfolio"]).toBe(HISTORY[i].value)
    }
  })

  it("el punto de simulación usa la etiqueta de fecha indicada y el valor stressed_value por escenario", () => {
    const results = [makeResult()]
    const data = buildStressChartData(results, "Portfolio", "Simulation")

    const simPoint = data[data.length - 1]
    expect(simPoint.date).toBe("Simulation")
    expect(simPoint["Cisne Negro Tecnológico"]).toBe(79_240)
  })

  it("el último punto histórico añade current_value por escenario sin perder el valor de la cartera", () => {
    const results = [makeResult()]
    const data = buildStressChartData(results, "Portfolio", "Simulation")

    const lastHistorical = data[HISTORY.length - 1]
    expect(lastHistorical["Portfolio"]).toBe(HISTORY[HISTORY.length - 1].value)
    expect(lastHistorical["Cisne Negro Tecnológico"]).toBe(99_800)
  })

  it("con múltiples escenarios, cada uno aporta su propia serie sin pisar la de la cartera", () => {
    const results = [
      makeResult({ scenario: "Escenario A", stressed_value: 50_000, current_value: 99_800 }),
      makeResult({ scenario: "Escenario B", stressed_value: 60_000, current_value: 99_800 }),
    ]
    const data = buildStressChartData(results, "Portfolio", "Simulation")

    const simPoint = data[data.length - 1]
    expect(simPoint["Escenario A"]).toBe(50_000)
    expect(simPoint["Escenario B"]).toBe(60_000)
    expect(simPoint["Portfolio"]).toBeUndefined()
  })

  it("sin resultados, no genera ningún punto", () => {
    expect(buildStressChartData([], "Portfolio", "Simulation")).toEqual([])
  })
})
