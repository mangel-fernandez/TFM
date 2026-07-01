"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { api } from "@/lib/api"
import { OnboardingStepCurrency } from "./OnboardingStepCurrency"
import { OnboardingStepRisk } from "./OnboardingStepRisk"
import { OnboardingStepImportPortfolio } from "./OnboardingStepImportPortfolio"
import { OnboardingNav } from "./OnboardingNav"

type Step = 1 | 2 | 3

/**
 * OnboardingWizard (F-012 R-007).
 *
 * Estado local acumulado — la persistencia se hace al final:
 * - Finalizar (paso 3): PATCH /api/user/profile (cumulative, solo campos
 *   capturados) + PATCH /api/user/preferences (onboarding_completed=true).
 * - Saltar todo: si hay campos capturados → PATCH profile + PATCH prefs;
 *   si no hay ninguno → solo PATCH prefs.
 * - Saltar paso: avanza sin persistir.
 * - Anterior: retrocede sin persistir.
 * - Redirect final a "/" tras persistencia OK.
 * - Errores de red: mensaje inline; los datos capturados se preservan en UI.
 */
export function OnboardingWizard() {
  const router = useRouter()
  const [step, setStep] = useState<Step>(1)
  const [currency, setCurrency] = useState<string | null>(null)
  const [risk, setRisk] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function persistAndRedirect(patchProfile: boolean) {
    setSaving(true)
    setError(null)
    try {
      if (patchProfile) {
        const profilePayload: Record<string, string> = {}
        if (currency) profilePayload.currency = currency
        if (risk) profilePayload.risk_profile = risk
        // Solo PATCH profile si hay algún campo capturado.
        if (Object.keys(profilePayload).length > 0) {
          await api.updateProfile(profilePayload)
        }
      }
      await api.updatePreferences({ onboarding_completed: true })
      router.push("/")
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar. Inténtalo de nuevo.")
    } finally {
      setSaving(false)
    }
  }

  function handleNext() {
    setError(null)
    if (step === 1) setStep(2)
    else if (step === 2) setStep(3)
  }

  function handlePrev() {
    setError(null)
    if (step === 3) setStep(2)
    else if (step === 2) setStep(1)
  }

  function handleSkipStep() {
    setError(null)
    // "Saltar paso" descarta la selección del paso actual y avanza.
    if (step === 1) {
      setCurrency(null)
      setStep(2)
    } else if (step === 2) {
      setRisk(null)
      setStep(3)
    }
  }

  async function handleSkipAll() {
    // Si no hay nada capturado (llamada desde paso 1 sin selección) → solo PATCH prefs.
    const hasProfileData = Boolean(currency) || Boolean(risk)
    await persistAndRedirect(hasProfileData)
  }

  async function handleFinish() {
    await persistAndRedirect(true)
  }

  return (
    <section className="max-w-xl mx-auto p-6">
      {step === 1 ? (
        <OnboardingStepCurrency value={currency} onChange={setCurrency} />
      ) : null}
      {step === 2 ? (
        <OnboardingStepRisk value={risk} onChange={setRisk} />
      ) : null}
      {step === 3 ? <OnboardingStepImportPortfolio /> : null}

      {error ? (
        <p className="text-sm text-red-600 mt-4" role="alert">
          {error}
        </p>
      ) : null}

      <OnboardingNav
        step={step}
        saving={saving}
        onPrev={handlePrev}
        onNext={handleNext}
        onSkipStep={handleSkipStep}
        onSkipAll={handleSkipAll}
        onFinish={handleFinish}
      />

      <p className="text-xs text-gray-500 mt-6">
        Si tienes algún error de conexión, puedes saltar todo el onboarding y
        completar tu configuración más tarde desde tu perfil.
      </p>
    </section>
  )
}

export default OnboardingWizard
