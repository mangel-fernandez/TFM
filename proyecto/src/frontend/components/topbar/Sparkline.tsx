/**
 * Mini-gráfico de línea SVG para las búsquedas recientes (F-016 R-006).
 * Sin dependencias: polyline normalizada al viewBox. Hereda el color del
 * texto (currentColor) vía metric-up/metric-down.
 */
export default function Sparkline({
  closes,
  positive,
}: {
  closes: number[]
  positive: boolean
}) {
  if (!Array.isArray(closes) || closes.length < 2) return null

  const min = Math.min(...closes)
  const max = Math.max(...closes)
  const range = max - min || 1
  const points = closes
    .map((c, i) => {
      const x = (i / (closes.length - 1)) * 64
      const y = 18 - ((c - min) / range) * 16
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")

  return (
    <svg
      viewBox="0 0 64 20"
      width="64"
      height="20"
      aria-hidden="true"
      data-testid="sparkline"
      className={`shrink-0 ${positive ? "metric-up" : "metric-down"}`}
    >
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}
