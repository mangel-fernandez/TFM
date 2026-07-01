"use client"

import React from "react"
import { RISK_PROFILES } from "@/lib/constants"

interface OnboardingStepRiskProps {
  value: string | null
  onChange: (risk: string) => void
}

/**
 * Paso 2 del wizard de onboarding (F-012 R-007.2/.3): selección de perfil de riesgo.
 */
export function OnboardingStepRisk({ value, onChange }: OnboardingStepRiskProps) {
  return (
    <div>
      <h2 className="text-xl font-semibold mb-2">Ajustes de inversión</h2>
      <p className="text-sm text-gray-600 mb-4">
        Elige cómo quieres invertir según tu tolerancia.
      </p>
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Opciones</legend>
        {RISK_PROFILES.map((r) => (
          <label key={r} className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="onboarding-risk"
              value={r}
              checked={value === r}
              onChange={() => onChange(r)}
            />
            <span>{r}</span>
          </label>
        ))}
      </fieldset>
      <p className="sr-only">perfil de riesgo</p>
    </div>
  )
}

export default OnboardingStepRisk
