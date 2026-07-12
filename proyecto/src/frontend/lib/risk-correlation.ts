export interface CorrelationPair {
  asset_1: string
  asset_2: string
  correlation: number
}

export type CorrelationLookup = Record<string, Record<string, number>>

/**
 * La API solo devuelve la mitad superior de la matriz (un par único por
 * combinación de tickers) para no duplicar datos en la respuesta. Aquí se
 * espeja en un lookup [ticker][ticker] para poder pintar una rejilla completa.
 */
export function buildCorrelationLookup(pairs: CorrelationPair[]): CorrelationLookup {
  const lookup: CorrelationLookup = {}
  for (const p of pairs) {
    lookup[p.asset_1] = lookup[p.asset_1] || {}
    lookup[p.asset_2] = lookup[p.asset_2] || {}
    lookup[p.asset_1][p.asset_2] = p.correlation
    lookup[p.asset_2][p.asset_1] = p.correlation
  }
  return lookup
}

/**
 * Devuelve 1 en la diagonal (autocorrelación trivial) y null cuando el par no
 * tiene histórico suficiente — para que ese activo siga apareciendo en la
 * rejilla como fila/columna con celdas vacías en vez de desaparecer.
 */
export function getCorrelationValue(
  lookup: CorrelationLookup,
  rowTicker: string,
  colTicker: string,
): number | null {
  if (rowTicker === colTicker) return 1
  return lookup[rowTicker]?.[colTicker] ?? null
}

/** Media de todos los pares — una lectura rápida de diversificación global. */
export function computeAverageCorrelation(pairs: CorrelationPair[]): number | null {
  if (pairs.length === 0) return null
  const sum = pairs.reduce((acc, p) => acc + p.correlation, 0)
  return sum / pairs.length
}

export interface ExtremeCorrelationPairs {
  highest: CorrelationPair | null
  lowest: CorrelationPair | null
}

/** Par con mayor y menor correlación (no en valor absoluto: el más negativo
 * cuenta como "menor", no el más cercano a cero). */
export function findExtremeCorrelationPairs(pairs: CorrelationPair[]): ExtremeCorrelationPairs {
  if (pairs.length === 0) return { highest: null, lowest: null }
  let highest = pairs[0]
  let lowest = pairs[0]
  for (const p of pairs) {
    if (p.correlation > highest.correlation) highest = p
    if (p.correlation < lowest.correlation) lowest = p
  }
  return { highest, lowest }
}
