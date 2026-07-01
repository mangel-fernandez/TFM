"use client"

import React from "react"
import { useSearchParams } from "next/navigation"
import LoginCard from "@/components/auth/LoginCard"
import { sanitizeNextUrl } from "@/lib/auth-redirect"

export default function LoginPage() {
  const searchParams = useSearchParams()
  const rawNext = searchParams?.get("next") ?? null
  const nextUrl = sanitizeNextUrl(rawNext)

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <LoginCard nextUrl={nextUrl} />
    </main>
  )
}
