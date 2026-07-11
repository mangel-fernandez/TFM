"use client"

import React, { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/lib/auth/useAuth"
import { api, type AlertOut } from "@/lib/api"
import AuthAction from "./topbar/AuthAction"
import GlobalSearch from "./topbar/GlobalSearch"
import LangSelector from "./topbar/LangSelector"
import CurrencySelector from "./topbar/CurrencySelector"
import NotificationsPanel from "./topbar/NotificationsPanel"

export default function Topbar() {
  const { user } = useAuth()
  const pathname = usePathname()
  const isSettingsActive = pathname === "/settings"
  const isAuthenticated = !!user
  const [alerts, setAlerts] = useState<AlertOut[]>([])

  const refreshAlerts = useCallback(() => {
    if (!isAuthenticated) return
    api.listAlerts().then(setAlerts).catch(() => { })
  }, [isAuthenticated])

  useEffect(() => {
    refreshAlerts()
  }, [refreshAlerts])

  return (
    <header
      className="fixed top-0 right-0 z-30 flex h-16 items-center justify-between border-b border-divider bg-surface px-gutter"
      style={{ width: "calc(100% - 16rem)" }}
    >
      <div className="flex items-center gap-4">
        <GlobalSearch />
      </div>

      <div className="flex items-center gap-2">
        <CurrencySelector isAuthenticated={isAuthenticated} />
        <LangSelector isAuthenticated={isAuthenticated} />
        <NotificationsPanel isAuthenticated={isAuthenticated} alerts={alerts} onAlertsChange={refreshAlerts} />

        {user && (
          <Link
            href="/settings"
            className={`p-2 transition-colors rounded-md ${isSettingsActive
                ? "text-accent-terra"
                : "text-on-surface-variant hover:text-ink-primary"
              }`}
            aria-label="Ajustes"
          >
            <span
              className="material-symbols-outlined text-[20px]"
              style={isSettingsActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
            >
              settings
            </span>
          </Link>
        )}

        <div className="h-5 w-px bg-divider mx-1" />
        <AuthAction />
      </div>
    </header>
  )
}
