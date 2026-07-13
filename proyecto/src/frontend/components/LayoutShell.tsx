"use client"

import { useState, useEffect } from "react"
import { usePathname } from "next/navigation"
import Sidebar from "./Sidebar"
import Topbar from "./Topbar"
import FloatingAssistant from "./chat/FloatingAssistant"
import BackendWakeBanner from "./BackendWakeBanner"
import { useTranslations } from "next-intl"
import { useAuth } from "@/lib/auth"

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
          <p className="text-xs uppercase font-medium tracking-wide" style={{ opacity: 0.5 }}>
            {c("footer_disclaimer")}
          </p>
          <div className="flex items-center gap-1.5 border-l border-divider/50 pl-3 ml-3 text-status-gold" title="Cumplimiento con EU AI Act">
            <span className="material-symbols-outlined text-[16px]">psychology</span>
            <span className="text-[11px] uppercase font-bold tracking-wider">IA-Assisted Content</span>
          </div>
        </div>
        <div className="flex gap-4">
          <a href="/privacy" className="text-xs uppercase font-medium tracking-wide hover:text-accent-terra transition-colors" style={{ opacity: 0.5 }}>
            {c("footer_privacy")}
          </a>
          <a href="/terms" className="text-xs uppercase font-medium tracking-wide hover:text-accent-terra transition-colors" style={{ opacity: 0.5 }}>
            {c("footer_terms")}
          </a>
        </div>
      </div>
    </footer>
  )
}

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { user } = useAuth()
  const [isGuest, setIsGuest] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsGuest(window.location.search.includes("guest=true") || sessionStorage.getItem("guest_mode") === "true")
    }
    setMounted(true)
  }, [])

  const isAuthPath = AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))

  if (!mounted) {
    return <div className="min-h-screen bg-surface" />
  }

  // Ocultar Chrome en Auth Paths y en la raíz si es un invitado consumiendo la Landing Page
  if (isAuthPath || (pathname === "/" && !user && !isGuest)) {
    return (
      <>
        <BackendWakeBanner />
        {children}
      </>
    )
  }


  return (
    <div className="flex">
      <BackendWakeBanner />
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
