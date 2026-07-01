"use client"

import React, { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import LoginCard from "@/components/auth/LoginCard"
import { sanitizeNextUrl } from "@/lib/auth-redirect"

function LoginPageContent() {
  const searchParams = useSearchParams()
  const rawNext = searchParams?.get("next") ?? null
  const nextUrl = sanitizeNextUrl(rawNext)

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <LoginCard nextUrl={nextUrl} />
    </main>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  )
}
