"use client"

import React, { Suspense } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import LoginCard from "@/components/auth/LoginCard"
import { sanitizeNextUrl } from "@/lib/auth-redirect"

function LoginPageContent() {
  const searchParams = useSearchParams()
  const rawNext = searchParams?.get("next") ?? null
  const nextUrl = sanitizeNextUrl(rawNext)
  const verified = searchParams?.get("verified") === "1"
  const t = useTranslations("auth")

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-gutter relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none flex items-center justify-center opacity-[0.04]">
        <div className="w-[80vw] h-[80vw] rounded-full border border-ink-primary border-dashed" />
        <div className="absolute w-[60vw] h-[60vw] rounded-full border border-ink-primary border-dashed" />
        <div className="absolute w-[40vw] h-[40vw] rounded-full border border-ink-primary border-dashed" />
      </div>
      <Link href="/" className="absolute top-6 left-6 sm:top-8 sm:left-8 flex items-center gap-2 text-on-surface-variant hover:text-ink-primary transition-colors text-sm font-medium z-20">
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        {t("back_home")}
      </Link>
      <LoginCard nextUrl={nextUrl} verified={verified} />
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  )
}
