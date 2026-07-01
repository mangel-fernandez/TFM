"use client"

import React from "react"
import AuthAction from "./topbar/AuthAction"

/**
 * Topbar de la app — client component reactivo a sesión.
 * El slot de auth conmuta entre LoginLink y UserMenu según useAuth().
 */
export default function Topbar() {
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

      <div className="flex items-center gap-3">
        <button
          type="button"
          className="p-2 text-on-surface-variant hover:text-ink-primary transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">notifications</span>
        </button>
        <button
          type="button"
          className="p-2 text-on-surface-variant hover:text-ink-primary transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">settings</span>
        </button>
        <div className="h-5 w-px bg-divider mx-1" />
        <AuthAction />
      </div>
    </header>
  )
}
