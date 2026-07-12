import { describe, it, expect } from "vitest"
import {
  buildCorrelationLookup, getCorrelationValue,
  computeAverageCorrelation, findExtremeCorrelationPairs,
} from "@/lib/risk-correlation"

describe("risk-correlation (heatmap de correlaciones, F-046)", () => {
  const pairs = [
    { asset_1: "AAPL", asset_2: "MSFT", correlation: 0.58 },
    { asset_1: "AAPL", asset_2: "TSLA", correlation: -0.12 },
  ]

  it("espeja cada par en ambas direcciones del lookup", () => {
    const lookup = buildCorrelationLookup(pairs)
    expect(lookup["AAPL"]["MSFT"]).toBe(0.58)
    expect(lookup["MSFT"]["AAPL"]).toBe(0.58)
    expect(lookup["AAPL"]["TSLA"]).toBe(-0.12)
    expect(lookup["TSLA"]["AAPL"]).toBe(-0.12)
  })

  it("la diagonal (mismo ticker) siempre vale 1, sin depender de los pares", () => {
    const lookup = buildCorrelationLookup(pairs)
    expect(getCorrelationValue(lookup, "AAPL", "AAPL")).toBe(1)
    expect(getCorrelationValue(lookup, "GOOG", "GOOG")).toBe(1)
  })

  it("devuelve el valor correcto en cualquier orden de tickers", () => {
    const lookup = buildCorrelationLookup(pairs)
    expect(getCorrelationValue(lookup, "AAPL", "MSFT")).toBe(0.58)
    expect(getCorrelationValue(lookup, "MSFT", "AAPL")).toBe(0.58)
  })

  it("un activo sin histórico suficiente devuelve null en vez de desaparecer (no lanza ni omite la celda)", () => {
    const lookup = buildCorrelationLookup(pairs)
    // GOOG está en la cartera pero no aparece en ningún par (sin datos)
    expect(getCorrelationValue(lookup, "AAPL", "GOOG")).toBeNull()
    expect(getCorrelationValue(lookup, "GOOG", "AAPL")).toBeNull()
  })

  it("sin pares, toda combinación no diagonal es null", () => {
    const lookup = buildCorrelationLookup([])
    expect(getCorrelationValue(lookup, "AAPL", "MSFT")).toBeNull()
    expect(getCorrelationValue(lookup, "AAPL", "AAPL")).toBe(1)
  })
})

describe("computeAverageCorrelation", () => {
  it("calcula la media simple de todos los pares", () => {
    const pairs = [
      { asset_1: "AAPL", asset_2: "MSFT", correlation: 0.6 },
      { asset_1: "AAPL", asset_2: "TSLA", correlation: -0.2 },
      { asset_1: "MSFT", asset_2: "TSLA", correlation: 0.2 },
    ]
    expect(computeAverageCorrelation(pairs)).toBeCloseTo(0.2, 5)
  })

  it("sin pares, devuelve null en vez de NaN", () => {
    expect(computeAverageCorrelation([])).toBeNull()
  })
})

describe("findExtremeCorrelationPairs", () => {
  const pairs = [
    { asset_1: "IBM", asset_2: "NVDA", correlation: -0.48 },
    { asset_1: "AAPL", asset_2: "MSFT", correlation: 0.64 },
    { asset_1: "SPCX", asset_2: "GOOG", correlation: 0.63 },
  ]

  it("identifica el par con mayor correlación (no en valor absoluto)", () => {
    const { highest } = findExtremeCorrelationPairs(pairs)
    expect(highest).toEqual({ asset_1: "AAPL", asset_2: "MSFT", correlation: 0.64 })
  })

  it("identifica el par con menor correlación (el más negativo, no el más cercano a 0)", () => {
    const { lowest } = findExtremeCorrelationPairs(pairs)
    expect(lowest).toEqual({ asset_1: "IBM", asset_2: "NVDA", correlation: -0.48 })
  })

  it("sin pares, devuelve null en ambos extremos", () => {
    expect(findExtremeCorrelationPairs([])).toEqual({ highest: null, lowest: null })
  })
})
