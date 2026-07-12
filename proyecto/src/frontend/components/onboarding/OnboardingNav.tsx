"use client"

import React from "react"
import { useTranslations } from "next-intl"

interface OnboardingNavProps {
  step: 1 | 2 | 3
  saving: boolean
  onPrev: () => void
  onNext: () => void
  onSkipStep: () => void
  onSkipAll: () => void
  onFinish: () => void
}

/**
 * Barra de navegación del wizard (F-012 R-007).
 * - Paso 1: Siguiente + Saltar paso + Saltar todo.
 * - Paso 2: Anterior + Siguiente + Saltar paso + Saltar todo.
 * - Paso 3: Anterior + Finalizar + Saltar todo.
 */
export function OnboardingNav({
  step,
  saving,
  onPrev,
  onNext,
  onSkipStep,
  onSkipAll,
  onFinish,
}: OnboardingNavProps) {
  const t = useTranslations("onboarding.nav")

  return (
    <div className="flex gap-2 flex-wrap mt-6">
      {step > 1 ? (
        <button
          type="button"
          onClick={onPrev}
          disabled={saving}
          className="btn-secondary"
        >
          {t("btn_prev")}
        </button>
      ) : null}

      {step < 3 ? (
        <button
          type="button"
          onClick={onNext}
          disabled={saving}
          className="btn-primary"
        >
          {t("btn_next")}
        </button>
      ) : (
        <button
          type="button"
          onClick={onFinish}
          disabled={saving}
          className="btn-primary"
        >
          {saving ? t("btn_saving") : t("btn_finish")}
        </button>
      )}

      {step < 3 ? (
        <button
          type="button"
          onClick={onSkipStep}
          disabled={saving}
          className="btn-ghost"
        >
          {t("btn_skip_step")}
        </button>
      ) : null}

      <button
        type="button"
        onClick={onSkipAll}
        disabled={saving}
        className="btn-ghost"
      >
        {t("btn_skip_all")}
      </button>
    </div>
  )
}

export default OnboardingNav
