"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import LoginForm from "./LoginForm"
import ForgotPasswordForm from "./ForgotPasswordForm"

interface LoginCardProps {
  nextUrl: string | null
  verified?: boolean
}

type Method = "password" | "forgot"

export default function LoginCard({ nextUrl, verified }: LoginCardProps) {
  const t = useTranslations("auth.login_card")
  const [method, setMethod] = useState<Method>("password")

  const isForgot = method === "forgot"

  return (
    <div className="w-full max-w-[440px] z-10">
      {/* Brand Header */}
      <div className="text-center mb-stack-lg flex flex-col items-center">
        <div className="flex items-center justify-center mb-stack-sm">
          <svg className="overflow-visible drop-shadow-sm" xmlns="http://www.w3.org/2000/svg" width="42" height="42" viewBox="0 0 24 24" fill="none"
            stroke="#D97757" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 1 0 0-8c-2 0-4 1.33-6 4Z" />
          </svg>
        </div>
        <h1
          className="font-display-lg mb-2 text-ink-primary"
          style={{ fontSize: "30px", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1 }}
        >
          AI Portfolio Analyzer
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant" style={{ maxWidth: "300px" }}>
          {t("subtitle")}
        </p>
      </div>

      {/* Email verified banner */}
      {verified && (
        <div className="auth-info-box mb-stack-md">
          <span className="material-symbols-outlined text-positive text-[20px] mt-0.5 shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>
            check_circle
          </span>
          <div>
            <p className="text-sm font-medium text-ink-primary">{t("email_verified_title")}</p>
            <p className="text-sm mt-0.5 text-on-surface-variant">{t("email_verified_desc")}</p>
          </div>
        </div>
      )}

      {/* Card */}
      <div className="rounded-xl p-6 relative overflow-hidden bg-surface-container-lowest border border-divider">
        {/* Subtle top accent */}
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-accent-terra to-transparent opacity-70" />

        <div className="mb-stack-md">
          <h2 className="font-headline-md text-headline-md mb-1 text-on-surface">
            {isForgot ? t("forgot_title") : t("login_title")}
          </h2>
          <p className="text-sm text-on-surface-variant">
            {isForgot ? t("forgot_subtitle") : t("login_subtitle")}
          </p>
        </div>

        {method === "password" && (
          <LoginForm nextUrl={nextUrl} onForgotPassword={() => setMethod("forgot")} />
        )}
        {method === "forgot" && <ForgotPasswordForm onBack={() => setMethod("password")} />}
      </div>

      {/* Signup CTA */}
      <div className="mt-stack-md">
        <div className="flex items-center gap-3 mb-stack-md">
          <div className="flex-1 h-px bg-divider" />
          <span className="text-xs font-medium uppercase tracking-widest text-outline opacity-50">o</span>
          <div className="flex-1 h-px bg-divider" />
        </div>
        <Link href="/signup" className="auth-cta-link">
          <span className="material-symbols-outlined text-[18px] text-accent-terra">person_add</span>
          {t("create_account")}
        </Link>
      </div>

      {/* Version footer */}
      <div className="mt-stack-md text-center" style={{ opacity: 0.25 }}>
        <span className="font-data-sm text-ink-primary" style={{ fontSize: "11px" }}>
          v0.2.0 · TFM · MiFID II Compliant
        </span>
      </div>
    </div>
  )
}
