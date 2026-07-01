"use client"

import React from "react"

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
  return (
    <div className="flex gap-2 flex-wrap mt-6">
      {step > 1 ? (
        <button
          type="button"
          onClick={onPrev}
          disabled={saving}
          className="btn-secondary"
        >
          Anterior
        </button>
      ) : null}

      {step < 3 ? (
        <button
          type="button"
          onClick={onNext}
          disabled={saving}
          className="btn-primary"
        >
          Siguiente
        </button>
      ) : (
        <button
          type="button"
          onClick={onFinish}
          disabled={saving}
          className="btn-primary"
        >
          {saving ? "Guardando…" : "Finalizar"}
        </button>
      )}

      {step < 3 ? (
        <button
          type="button"
          onClick={onSkipStep}
          disabled={saving}
          className="btn-ghost"
        >
          Saltar paso
        </button>
      ) : null}

      <button
        type="button"
        onClick={onSkipAll}
        disabled={saving}
        className="btn-ghost"
      >
        Saltar todo
      </button>
    </div>
  )
}

export default OnboardingNav
