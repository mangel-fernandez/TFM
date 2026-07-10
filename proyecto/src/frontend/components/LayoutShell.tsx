"use client"

import { usePathname } from "next/navigation"
import Sidebar from "./Sidebar"
import Topbar from "./Topbar"
import FloatingAssistant from "./chat/FloatingAssistant"
import { useTranslations } from "next-intl"

const AUTH_PATHS = ["/login", "/signup", "/onboarding", "/reset-password"]

function Footer() {
  const c = useTranslations("common")
  return (
    <footer
      className="fixed bottom-0 right-0 z-20 border-t border-divider bg-surface-container-low px-gutter h-[36px] flex flex-col justify-center"
      style={{ width: "calc(100% - 16rem)" }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <p className="text-[10px] uppercase font-medium tracking-wide" style={{ opacity: 0.5 }}>
            {c("footer_disclaimer")}
          </p>
          <div className="flex items-center gap-1.5 border-l border-divider/50 pl-3 ml-2 text-status-gold" title="Cumplimiento con EU AI Act">
            <span className="material-symbols-outlined text-[15px]">psychology</span>
            <span className="text-[10px] uppercase font-bold tracking-wider">IA-Assisted Content</span>
          </div>
        </div>
        <div className="flex gap-4">
          <a href="/privacy" className="text-[10px] uppercase font-medium tracking-wide hover:text-accent-terra transition-colors" style={{ opacity: 0.5 }}>
            {c("footer_privacy")}
          </a>
          <a href="#" className="text-[10px] uppercase font-medium tracking-wide hover:text-accent-terra transition-colors" style={{ opacity: 0.5 }}>
            {c("footer_terms")}
          </a>
        </div>
      </div>
    </footer>
  )
}

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAuth = AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))

  if (isAuth) {
    return <>{children}</>
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="ml-64 flex min-h-screen min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 pt-24 pb-32 px-gutter">
          <div className="mx-auto" style={{ maxWidth: "1440px" }}>
            {children}
          </div>
        </main>
        <Footer />
      </div>
      <FloatingAssistant />
    </div>
  )
}
