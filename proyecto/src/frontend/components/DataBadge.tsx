export function DataBadge({ source, delay, currency, updated }: {
  source: string
  delay?: string
  currency?: string
  updated?: string
}) {
  return (
    <span className="inline-flex items-center gap-1.5 font-data-sm text-data-sm text-on-surface-variant">
      <span className="text-accent-terra">●</span>
      {source}
      {delay && <> · {delay}</>}
      {currency && <> · {currency}</>}
      {updated && <> · {updated}</>}
    </span>
  )
}

export function MifidBadge() {
  return (
    <div className="badge-mifid">
      <span className="material-symbols-outlined text-[14px] text-accent-terra">policy</span>
      <span className="font-data-sm text-data-sm text-on-surface-variant">MiFID II Compliant View</span>
    </div>
  )
}
