"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/lib/auth/useAuth"
import AuthAction from "./topbar/AuthAction"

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
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
            search
          </span>
          <input
            type="text"
            placeholder="Buscar activos..."
            className="input pl-10 w-64"
          />
        </div>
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
