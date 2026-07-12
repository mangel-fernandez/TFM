"use client"

import React from "react"
import { useTranslations } from "next-intl"

/**
 * Paso 3 del wizard de onboarding (F-012 R-007.3/.4): importar cartera (opcional).
 * Este paso es meramente informativo — la importación real se hace más tarde
 * desde /portfolio. Aquí se ofrece la opción de saltar y finalizar.
 */
export function OnboardingStepImportPortfolio() {
  const t = useTranslations("onboarding.step_import")
  return (
    <div>
      <h2 className="text-xl font-semibold mb-2">{t("title")}</h2>
      <p className="text-sm text-gray-600 mb-4">
        {t("subtitle")}
      </p>
    </div>
  )
}

export default OnboardingStepImportPortfolio
