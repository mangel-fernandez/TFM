"use client"

import React from "react"
import { AuthProvider } from "@/lib/auth/AuthProvider"

/**
 * Contenedor cliente de todos los context providers de la app.
 * Futuros providers (theme, query cache, etc.) se añaden aquí sin tocar layout.
 */
export default function Providers({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>
}
