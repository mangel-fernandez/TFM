"use client"

import React from "react"
import { useTranslations } from "next-intl"

interface VerifyEmailScreenProps {
  email?: string | null
}

/**
 * Pantalla mostrada tras un registro exitoso: pide al usuario revisar su email
 * para completar el proceso de verificación.
 */
export default function VerifyEmailScreen({ email }: VerifyEmailScreenProps) {
  const t = useTranslations("auth.verify_email")
  return (
    <div className="card p-6 max-w-md mx-auto">
      <h2 className="text-lg font-semibold text-ink-primary mb-2">
        {t("title")}
      </h2>
      <p className="text-sm text-on-surface-variant">
        {t("line1")}
        {email ? (
          <>
            {t("line2")}<span className="text-ink-primary font-medium">{email}</span>
          </>
        ) : null}
        {t("line3")}
      </p>
    </div>
  )
}
