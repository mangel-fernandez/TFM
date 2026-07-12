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
