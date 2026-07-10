"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"

const NAV_ITEMS = [
  { href: "/", label: "home", icon: "home" },
  { href: "/portfolio", label: "portfolio", icon: "pie_chart" },
  { href: "/compare", label: "compare", icon: "compare_arrows" },
  { href: "/risk", label: "risk", icon: "warning" },
  { href: "/lab", label: "lab", icon: "biotech" },
  { href: "/news", label: "news", icon: "article" },
]

export default function Sidebar() {
  const pathname = usePathname()
  const t = useTranslations("navigation")

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-divider bg-paper-base">
      <div className="flex items-center gap-2.5 border-b border-divider px-5 py-4">
        <span className="material-symbols-outlined text-accent-terra text-[32px]" style={{ fontVariationSettings: "'wght' 600" }}>all_inclusive</span>
        <div className="flex flex-col justify-center">
          <p className="font-headline-md text-headline-md text-ink-primary tracking-tight leading-tight" style={{ fontSize: "16px" }}>
            AI Portfolio Analyzer
          </p>
          <p className="label-caps mt-0.5" style={{ opacity: 0.7 }}>Institutional Access</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${isActive ? "active" : ""}`}
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                {item.icon}
              </span>
              {t(item.label)}
            </Link>
          )
        })}
      </nav>

      <div className="px-4 pb-4">
        <Link href="/portfolio" className="btn-primary w-full text-center justify-center">
          <span className="material-symbols-outlined text-[18px] mr-2">add</span>
          {t("new_analysis")}
        </Link>
      </div>

      <div className="border-t border-divider px-4 h-[36px] flex items-center">
        <p className="text-[10px] uppercase font-medium tracking-wide" style={{ opacity: 0.5 }}>v0.2.0 · TFM</p>
      </div>
    </aside>
  )
}
