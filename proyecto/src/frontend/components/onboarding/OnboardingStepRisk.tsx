"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { RISK_PROFILES } from "@/lib/constants"

interface OnboardingStepRiskProps {
  value: string | null
  onChange: (risk: string) => void
}

/**
 * Paso 2 del wizard de onboarding (F-012 R-007.2/.3): selección de perfil de riesgo.
 */
export function OnboardingStepRisk({ value, onChange }: OnboardingStepRiskProps) {
  const t = useTranslations("onboarding.step_risk")
  const tRisk = useTranslations("risk_profiles")

  return (
    <div>
      <h2 className="text-xl font-semibold mb-2">{t("title")}</h2>
      <p className="text-sm text-gray-600 mb-4">
        {t("subtitle")}
      </p>
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">{t("options_sr")}</legend>
        {RISK_PROFILES.map((r) => (
          <label key={r} className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="onboarding-risk"
              value={r}
              checked={value === r}
              onChange={() => onChange(r)}
            />
            <span>{tRisk(r)}</span>
          </label>
        ))}
      </fieldset>
      <p className="sr-only">{t("risk_profile_sr")}</p>
    </div>
  )
}

export default OnboardingStepRisk
