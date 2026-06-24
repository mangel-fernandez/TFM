import type { Metadata } from "next"
import Link from "next/link"
import "./globals.css"

export const metadata: Metadata = {
  title: "AI Portfolio Analyzer",
  description: "Análisis financiero multi-activo con asistencia de IA",
}

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: "◈" },
  { href: "/portfolio", label: "Cartera", icon: "○" },
  { href: "/news", label: "Noticias", icon: "◎" },
  { href: "/compare", label: "Comparar", icon: "⇄" },
  { href: "/chat", label: "Asistente", icon: "✦" },
  { href: "/risk", label: "Riesgos", icon: "▲" },
]

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es" className="dark">
      <body className="min-h-screen">
        <div className="flex">
          <aside className="fixed left-0 top-0 z-40 flex h-screen w-56 flex-col border-r border-gray-800/60 bg-[#0a0f1e]">
            <div className="flex items-center gap-2.5 border-b border-gray-800/60 px-5 py-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
                A
              </span>
              <div>
                <p className="text-sm font-semibold text-gray-100">Portfolio AI</p>
                <p className="text-[10px] text-gray-500">Analytics</p>
              </div>
            </div>

            <nav className="flex-1 space-y-1 px-3 py-4">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="nav-link"
                >
                  <span className="w-5 text-center text-sm">{item.icon}</span>
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="border-t border-gray-800/60 px-4 py-3">
              <p className="text-[11px] text-gray-600">v0.1.0 · TFM</p>
            </div>
          </aside>

          <main className="ml-56 min-h-screen w-full bg-[#0a0f1e]">
            <div className="hero-glow pointer-events-none fixed inset-0" />
            <div className="relative z-10 mx-auto max-w-7xl px-6 py-8">
              {children}
            </div>
          </main>
        </div>
      </body>
    </html>
  )
}
