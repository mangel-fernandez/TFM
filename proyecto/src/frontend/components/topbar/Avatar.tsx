"use client"

import React from "react"

/**
 * Deriva iniciales del email. "ada.byron@example.com" → "AB", "john@doe.com" → "J".
 * Toma la parte local (antes de @), separa por . _ - + y usa las 2 primeras.
 */
export function initialsFromEmail(email: string | null | undefined): string {
  if (!email || typeof email !== "string") return "?"
  const local = email.split("@")[0] ?? ""
  if (!local) return "?"
  const parts = local.split(/[._\-+]/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase()
  }
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase()
}

export default function Avatar({ email }: { email: string | null | undefined }) {
  const initials = initialsFromEmail(email)
  return (
    <span
      data-testid="user-avatar"
      aria-label="Avatar de usuario"
      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent-terra text-on-accent text-xs font-semibold"
    >
      {initials}
    </span>
  )
}
