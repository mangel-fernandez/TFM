import { useNumberLocale, formatNumber } from "@/lib/number-locale"

export function PriceDisplay({ value, size = "sm" }: { value: number; size?: "sm" | "lg" }) {
  const numberLocale = useNumberLocale()
  const cls = size === "lg" ? "font-data-lg text-data-lg" : "font-data-sm text-data-sm"
  const icon = value > 0 ? "trending_up" : value < 0 ? "trending_down" : "remove"
  const color = value > 0 ? "text-positive" : value < 0 ? "text-accent-terra" : "text-status-gold"

  return (
    <span className={`${cls} ${color} inline-flex items-center gap-0.5`}>
      <span className="material-symbols-outlined text-[14px]">{icon}</span>
      {value > 0 ? "+" : ""}{formatNumber(value, numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
    </span>
  )
}
