"use client"

import React from "react"

/**
 * Hint visual con las reglas de password para el registro.
 * Se muestra bajo el input de contraseña en SignupForm.
 */
export default function PasswordRulesHint() {
  return (
    <ul className="mt-2 text-xs text-on-surface-variant space-y-1 list-disc list-inside">
      <li>Al menos 8 caracteres</li>
      <li>Al menos una letra mayúscula</li>
      <li>Al menos un número</li>
    </ul>
  )
}
