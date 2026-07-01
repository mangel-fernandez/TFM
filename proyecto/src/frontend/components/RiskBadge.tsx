const styles = {
  ok:   "bg-positive-subtle text-positive border border-positive/20",
  warn: "bg-neutral-warn-subtle text-status-gold border border-status-gold/20",
  high: "bg-negative-subtle text-accent-terra border border-accent-terra/20",
}

const labels = {
  ok: "● Diversificada",
  warn: "● Atención",
  high: "● Concentración",
}

export function RiskBadge({ level }: { level: "ok" | "warn" | "high" }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-label-caps text-label-caps ${styles[level]}`}>
      {labels[level]}
    </span>
  )
}
