"use client"

import React from "react"
import { CURRENCIES } from "@/lib/constants"

interface OnboardingStepCurrencyProps {
  value: string | null
  onChange: (currency: string) => void
}

/**
 * Paso 1 del wizard de onboarding (F-012 R-007.1/.2): selección de divisa.
 */
export function OnboardingStepCurrency({ value, onChange }: OnboardingStepCurrencyProps) {
  return (
    <div>
      <h2 className="text-xl font-semibold mb-2">Configura tu cuenta</h2>
      <p className="text-sm text-gray-600 mb-4">
        Elige tu divisa preferida.
      </p>
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Opciones</legend>
        {CURRENCIES.map((c) => (
          <label key={c} className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="onboarding-currency"
              value={c}
              checked={value === c}
              onChange={() => onChange(c)}
            />
            <span>{c}</span>
          </label>
        ))}
      </fieldset>
    </div>
  )
}

export default OnboardingStepCurrency
