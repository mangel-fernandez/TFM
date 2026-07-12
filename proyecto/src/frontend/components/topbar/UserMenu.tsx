"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useAuth } from "@/lib/auth/useAuth"
import { useTranslations } from "next-intl"
import Avatar from "./Avatar"

interface UserMenuProps {
  email: string | null | undefined
}

/**
 * Botón con avatar → despliega dropdown con "Perfil" y "Cerrar sesión".
 */
export default function UserMenu({ email }: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const { signOut } = useAuth()
  const t = useTranslations("topbar")

  useEffect(() => {
    if (!open) return
    function onDocClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onDocClick)
    return () => document.removeEventListener("mousedown", onDocClick)
  }, [open])

  async function handleLogout() {
    setOpen(false)
    try {
      await signOut()
    } catch {
      /* noop */
    }
    // @supabase/ssr guarda tokens en cookies y localStorage (claves sb-*).
    // Los limpiamos explícitamente por si signOut() no los borra a tiempo.
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("sb-"))
        .forEach((k) => localStorage.removeItem(k))
      document.cookie.split(";").forEach((c) => {
        const name = c.split("=")[0].trim()
        if (name.startsWith("sb-")) {
          document.cookie = `${name}=; max-age=0; path=/`
        }
      })
    } catch {
      /* noop */
    }
    window.location.replace("/")
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Menú de usuario"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center rounded-full focus:outline-none focus:ring-2 focus:ring-accent-terra"
      >
        <Avatar email={email} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-48 rounded-md border border-divider bg-surface shadow-lg z-40"
        >
          <Link
            href="/profile"
            className="block px-4 py-2 text-sm text-ink-primary hover:bg-surface-container-low"
            onClick={() => setOpen(false)}
          >
            {t("profile")}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="block w-full text-left px-4 py-2 text-sm text-ink-primary hover:bg-surface-container-low"
          >
            {t("logout")}
          </button>
        </div>
      ) : null}
    </div>
  )
}
