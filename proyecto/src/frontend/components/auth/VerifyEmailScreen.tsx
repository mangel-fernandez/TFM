"use client"

import React from "react"

interface VerifyEmailScreenProps {
  email?: string | null
}

/**
 * Pantalla mostrada tras un registro exitoso: pide al usuario revisar su email
 * para completar el proceso de verificación.
 */
export default function VerifyEmailScreen({ email }: VerifyEmailScreenProps) {
  return (
    <div className="card p-6 max-w-md mx-auto">
      <h2 className="text-lg font-semibold text-ink-primary mb-2">
        Revisa tu email
      </h2>
      <p className="text-sm text-on-surface-variant">
        Te hemos enviado un enlace para verificar tu cuenta
        {email ? (
          <>
            {" "}a <span className="text-ink-primary font-medium">{email}</span>
          </>
        ) : null}
        . Haz clic en el enlace del correo para completar el registro.
      </p>
    </div>
  )
}
