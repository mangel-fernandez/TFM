"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

const NAV_ITEMS = [
  { href: "/", label: "Inicio", icon: "home" },
  { href: "/portfolio", label: "Cartera", icon: "pie_chart" },
  { href: "/news", label: "Noticias", icon: "article" },
  { href: "/compare", label: "Comparar", icon: "compare_arrows" },
  { href: "/chat", label: "Asistente IA", icon: "auto_awesome" },
  { href: "/risk", label: "Riesgos", icon: "warning" },
  { href: "/lab", label: "Laboratorio", icon: "biotech" },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-divider bg-paper-base">
      <div className="flex items-center gap-3 border-b border-divider px-5 py-4">
        <span className="material-symbols-outlined text-accent-terra text-[28px]">terminal</span>
        <div>
          <p className="font-headline-md text-headline-md text-ink-primary" style={{ fontSize: "16px" }}>
            Terminal
          </p>
          <p className="label-caps" style={{ opacity: 0.7 }}>Institutional Access</p>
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
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="px-4 pb-4">
        <Link href="/portfolio" className="btn-primary w-full text-center justify-center">
          <span className="material-symbols-outlined text-[18px] mr-2">add</span>
          Nuevo análisis
        </Link>
      </div>

      <div className="border-t border-divider px-3 py-2">
        <Link
          href="/settings"
          className={`nav-link ${pathname === "/settings" ? "active" : ""}`}
        >
          <span
            className="material-symbols-outlined text-[20px]"
            style={pathname === "/settings" ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            settings
          </span>
          Ajustes
        </Link>
      </div>

      <div className="border-t border-divider px-4 py-3">
        <p className="label-caps" style={{ opacity: 0.5 }}>v0.2.0 · TFM</p>
      </div>
    </aside>
  )
}
