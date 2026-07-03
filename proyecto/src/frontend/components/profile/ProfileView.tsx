"use client"

import React, { useCallback, useEffect, useState } from "react"
import { useAuth } from "@/lib/auth/useAuth"
import { api, type UserMeResponse } from "@/lib/api"
import { CURRENCIES, RISK_PROFILES } from "@/lib/constants"

const RISK_LABEL: Record<string, string> = {
  conservative: "Conservador",
  moderate: "Moderado",
  aggressive: "Agresivo",
}
import { ExportDataButton } from "./ExportDataButton"
import { DeleteAccountModal } from "./DeleteAccountModal"

/**
 * ProfileView (F-012 R-008).
 * - Fetch GET /api/user/me al montar (R-008.1).
 * - Edición inline de currency + risk_profile → PATCH /api/user/profile (R-008.1b).
 * - Botones GDPR: Export (descarga blob) + Delete (abre modal) (R-008.4).
 */
export function ProfileView() {
  const { user } = useAuth()
  const [data, setData] = useState<UserMeResponse | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editFirstName, setEditFirstName] = useState<string>("")
  const [editLastName, setEditLastName] = useState<string>("")
  const [editBirthDate, setEditBirthDate] = useState<string>("")
  const [editCurrency, setEditCurrency] = useState<string>("EUR")
  const [editRisk, setEditRisk] = useState<string>("moderate")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const load = useCallback(async () => {
    try {
      const me = await api.userMe()
      setData(me)
      setEditFirstName(me.profile.first_name ?? "")
      setEditLastName(me.profile.last_name ?? "")
      setEditBirthDate(me.profile.birth_date ?? "")
      setEditCurrency(me.profile.currency ?? "EUR")
      setEditRisk(me.profile.risk_profile ?? "moderate")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error cargando perfil")
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      await api.updateProfile({
        first_name: editFirstName.trim() || null,
        last_name: editLastName.trim() || null,
        birth_date: editBirthDate || null,
        currency: editCurrency,
        risk_profile: editRisk,
      })
      setIsEditing(false)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
      <h1 className="text-2xl font-semibold mb-4">Mi perfil</h1>

      <dl className="space-y-2 mb-6">
        <div className="flex gap-2">
          <dt className="w-40 text-sm text-gray-600">Email</dt>
          <dd className="text-sm">{user?.email ?? data?.profile.email ?? ""}</dd>
        </div>
        <div className="flex gap-2 items-center">
          <dt className="w-40 text-sm text-gray-600">Nombre</dt>
          <dd className="text-sm">
            {isEditing ? (
              <input
                type="text"
                aria-label="Nombre"
                value={editFirstName}
                onChange={(e) => setEditFirstName(e.target.value)}
                maxLength={80}
                className="border rounded px-2 py-1 text-sm"
              />
            ) : (
              <span>{data?.profile.first_name || "—"}</span>
            )}
          </dd>
        </div>
        <div className="flex gap-2 items-center">
          <dt className="w-40 text-sm text-gray-600">Apellidos</dt>
          <dd className="text-sm">
            {isEditing ? (
              <input
                type="text"
                aria-label="Apellidos"
                value={editLastName}
                onChange={(e) => setEditLastName(e.target.value)}
                maxLength={120}
                className="border rounded px-2 py-1 text-sm"
              />
            ) : (
              <span>{data?.profile.last_name || "—"}</span>
            )}
          </dd>
        </div>
        <div className="flex gap-2 items-center">
          <dt className="w-40 text-sm text-gray-600">Fecha de nacimiento</dt>
          <dd className="text-sm">
            {isEditing ? (
              <input
                type="date"
                aria-label="Fecha de nacimiento"
                value={editBirthDate}
                onChange={(e) => setEditBirthDate(e.target.value)}
                min="1900-01-01"
                max={new Date().toISOString().slice(0, 10)}
                className="border rounded px-2 py-1 text-sm"
              />
            ) : (
              <span>{data?.profile.birth_date || "—"}</span>
            )}
          </dd>
        </div>
        <div className="flex gap-2 items-center">
          <dt className="w-40 text-sm text-gray-600">Divisa</dt>
          <dd className="text-sm">
            {isEditing ? (
              <fieldset className="flex gap-3">
                <legend className="sr-only">Divisa</legend>
                {CURRENCIES.map((c) => (
                  <label key={c} className="flex items-center gap-1">
                    <input
                      type="radio"
                      name="currency"
                      value={c}
                      checked={editCurrency === c}
                      onChange={() => setEditCurrency(c)}
                    />
                    {c}
                  </label>
                ))}
              </fieldset>
            ) : (
              <span>{data?.profile.currency ?? ""}</span>
            )}
          </dd>
        </div>
        <div className="flex gap-2 items-center">
          <dt className="w-40 text-sm text-gray-600">Perfil de riesgo</dt>
          <dd className="text-sm">
            {isEditing ? (
              <fieldset className="flex gap-3">
                <legend className="sr-only">Perfil de riesgo</legend>
                {RISK_PROFILES.map((r) => (
                  <label key={r} className="flex items-center gap-1">
                    <input
                      type="radio"
                      name="risk_profile"
                      value={r}
                      checked={editRisk === r}
                      onChange={() => setEditRisk(r)}
                    />
                    {RISK_LABEL[r] ?? r}
                  </label>
                ))}
              </fieldset>
            ) : (
              <span>{RISK_LABEL[data?.profile.risk_profile ?? ""] ?? data?.profile.risk_profile ?? ""}</span>
            )}
          </dd>
        </div>
      </dl>

      {error ? (
        <p className="text-sm text-red-600 mb-3" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex gap-2 mb-8">
        {isEditing ? (
          <>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn-primary"
            >
              {saving ? "Guardando…" : "Guardar"}
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="btn-secondary"
          >
            Editar
          </button>
        )}
      </div>

      <div className="border-t pt-6">
        <h2 className="text-lg font-semibold mb-1">Mis datos (GDPR)</h2>
        <p className="text-sm text-gray-600 mb-5">
          Esta plataforma cumple el Reglamento General de Protección de Datos (RGPD).
          Desde aquí puedes ejercer tus derechos sobre la información que guardamos de ti.
        </p>

        <div className="space-y-5">
          <div>
            <h3 className="text-sm font-semibold mb-1">Descargar mis datos</h3>
            <p className="text-sm text-gray-600 mb-2">
              Obtén una copia completa en formato JSON de tu perfil, preferencias y
              carteras. Corresponde a tus derechos de acceso y portabilidad
              (arts. 15 y 20 RGPD): puedes consultar qué datos tenemos y llevártelos
              a otro servicio.
            </p>
            <ExportDataButton />
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-1">Eliminar mi cuenta</h3>
            <p className="text-sm text-gray-600 mb-2">
              Borra de forma permanente tu cuenta y todos los datos asociados
              (perfil, preferencias, carteras e historial). Corresponde a tu derecho
              de supresión (art. 17 RGPD). Esta acción es irreversible: te pediremos
              confirmación antes de ejecutarla.
            </p>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="btn-danger"
            >
              Eliminar mi cuenta
            </button>
          </div>
        </div>
      </div>

      <DeleteAccountModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
      />
    </section>
  )
}

export default ProfileView
