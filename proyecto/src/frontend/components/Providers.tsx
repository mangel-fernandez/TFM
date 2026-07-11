"use client"

import React from "react"
import { AuthProvider } from "@/lib/auth/AuthProvider"
import { ThemeProvider } from "@/lib/theme/ThemeProvider"
import { CurrencyProvider } from "@/components/providers/CurrencyProvider"

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <CurrencyProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </CurrencyProvider>
    </AuthProvider>
  )
}
