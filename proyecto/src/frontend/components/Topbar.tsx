"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/lib/auth/useAuth"
import AuthAction from "./topbar/AuthAction"
import GlobalSearch from "./topbar/GlobalSearch"

export default function Topbar() {
  const { user } = useAuth()
  const pathname = usePathname()
  const isSettingsActive = pathname === "/settings"

  return (
    <header
      className="fixed top-0 right-0 z-30 flex h-16 items-center justify-between border-b border-divider bg-surface px-gutter"
      style={{ width: "calc(100% - 16rem)" }}
    >
      <div className="flex items-center gap-4">
        <GlobalSearch />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="p-2 text-on-surface-variant hover:text-ink-primary transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">notifications</span>
        </button>

        {user && (
          <Link
            href="/settings"
            className={`p-2 transition-colors rounded-md ${
              isSettingsActive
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
