"use client"

import React from "react"

/**
 * Paso 3 del wizard de onboarding (F-012 R-007.3/.4): importar cartera (opcional).
 * Este paso es meramente informativo — la importación real se hace más tarde
 * desde /portfolio. Aquí se ofrece la opción de saltar y finalizar.
 */
export function OnboardingStepImportPortfolio() {
  return (
    <div>
      <h2 className="text-xl font-semibold mb-2">Último paso opcional</h2>
      <p className="text-sm text-gray-600 mb-4">
        Puedes importar cartera más adelante desde tu perfil.
      </p>
    </div>
  )
}

export default OnboardingStepImportPortfolio
