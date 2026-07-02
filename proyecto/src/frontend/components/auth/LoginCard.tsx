"use client"

import React, { useState } from "react"
import Link from "next/link"
import LoginForm from "./LoginForm"
import ForgotPasswordForm from "./ForgotPasswordForm"

interface LoginCardProps {
  nextUrl: string | null
}

type Method = "password" | "forgot"

export default function LoginCard({ nextUrl }: LoginCardProps) {
  const [method, setMethod] = useState<Method>("password")

  const isForgot = method === "forgot"

  return (
    <div className="w-full max-w-[440px] z-10">
      {/* Brand Header */}
      <div className="text-center mb-stack-lg flex flex-col items-center">
        <div className="w-12 h-12 bg-ink-primary text-on-primary rounded-lg flex items-center justify-center mb-stack-sm shadow-sm border border-divider">
          <span className="material-symbols-outlined text-[24px]">terminal</span>
        </div>
        <h1
          className="font-display-lg text-ink-primary mb-2"
          style={{ fontSize: "30px", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1 }}
        >
          AI Portfolio Analyzer
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant" style={{ maxWidth: "300px" }}>
          Terminal Institucional. Acceso restringido.
        </p>
      </div>

      {/* Card */}
      <div
        className="bg-surface-container-lowest border border-divider rounded-xl relative overflow-hidden"
        style={{ padding: "24px" }}
      >
        {/* Subtle top accent */}
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-accent-terra to-transparent opacity-60" />

        <div className="mb-stack-md">
          <h2 className="font-headline-md text-headline-md text-ink-primary mb-1">
            {isForgot ? "Recuperar contraseña" : "Iniciar Sesión"}
          </h2>
          <p className="text-sm text-on-surface-variant">
            {isForgot ? "Te enviaremos un enlace de recuperación" : "Identifíquese para continuar"}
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
          <span className="text-xs text-on-surface-variant font-medium uppercase tracking-widest">o</span>
          <div className="flex-1 h-px bg-divider" />
        </div>
        <Link
          href="/signup"
          className="flex items-center justify-center gap-2 w-full border border-divider rounded-xl py-3 text-sm font-medium text-ink-primary bg-surface-container-lowest hover:bg-surface-container-low hover:border-outline-variant transition-all"
        >
          <span className="material-symbols-outlined text-[18px] text-accent-terra">person_add</span>
          Crear una cuenta nueva
        </Link>
      </div>

      {/* Version footer */}
      <div className="mt-stack-md text-center" style={{ opacity: 0.4 }}>
        <span className="font-data-sm text-data-sm text-on-surface-variant" style={{ fontSize: "11px" }}>
          v0.2.0 · TFM · MiFID II Compliant
        </span>
      </div>
    </div>
  )
}
