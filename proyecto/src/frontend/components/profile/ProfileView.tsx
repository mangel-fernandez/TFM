"use client"

import React, { useCallback, useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { useAuth } from "@/lib/auth/useAuth"
import { api, type UserMeResponse } from "@/lib/api"
import { CURRENCIES, RISK_PROFILES } from "@/lib/constants"
import { ExportDataButton } from "./ExportDataButton"
import { DeleteAccountModal } from "./DeleteAccountModal"
import { ChangePasswordForm } from "./ChangePasswordForm"

const ERR_LOAD_SENTINEL = "__ERR_LOAD__"

/**
 * ProfileView (F-012 R-008).
 * - Fetch GET /api/user/me al montar (R-008.1).
 * - Edición inline de currency + risk_profile → PATCH /api/user/profile (R-008.1b).
 * - Botones GDPR: Export (descarga blob) + Delete (abre modal) (R-008.4).
 */
export function ProfileView() {
  const { user } = useAuth()
  const t = useTranslations("profile.view")
  const tRisk = useTranslations("risk_profiles")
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
      // Sentinel en vez de t("err_load") directamente: así `load` no depende
      // de `t` (evita re-crear el callback en cada cambio de idioma) y la
      // traducción real ocurre en el render, donde `t` siempre está fresco.
      setError(e instanceof Error ? e.message : ERR_LOAD_SENTINEL)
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
      setError(e instanceof Error ? e.message : t("err_save"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
      <h1 className="text-2xl font-semibold mb-4">{t("title")}</h1>

      <dl className="space-y-2 mb-6">
        <div className="flex gap-2">
          <dt className="w-40 text-sm text-on-surface-variant">{t("lbl_email")}</dt>
          <dd className="text-sm">{user?.email ?? data?.profile.email ?? ""}</dd>
        </div>
        <div className="flex gap-2 items-center">
          <dt className="w-40 text-sm text-on-surface-variant">{t("lbl_name")}</dt>
          <dd className="text-sm">
            {isEditing ? (
              <input
                type="text"
                aria-label={t("lbl_name")}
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
          <dt className="w-40 text-sm text-on-surface-variant">{t("lbl_last_name")}</dt>
          <dd className="text-sm">
            {isEditing ? (
              <input
                type="text"
                aria-label={t("lbl_last_name")}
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
          <dt className="w-40 text-sm text-on-surface-variant">{t("lbl_birth")}</dt>
          <dd className="text-sm">
            {isEditing ? (
              <input
                type="date"
                aria-label={t("lbl_birth")}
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
          <dt className="w-40 text-sm text-on-surface-variant">{t("lbl_currency")}</dt>
          <dd className="text-sm">
            {isEditing ? (
              <fieldset className="flex gap-3">
                <legend className="sr-only">{t("lbl_currency")}</legend>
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
          <dt className="w-40 text-sm text-on-surface-variant">{t("lbl_risk")}</dt>
          <dd className="text-sm">
            {isEditing ? (
              <fieldset className="flex gap-3">
                <legend className="sr-only">{t("lbl_risk")}</legend>
                {RISK_PROFILES.map((r) => (
                  <label key={r} className="flex items-center gap-1">
                    <input
                      type="radio"
                      name="risk_profile"
                      value={r}
                      checked={editRisk === r}
                      onChange={() => setEditRisk(r)}
                    />
                    {tRisk(r)}
                  </label>
                ))}
              </fieldset>
            ) : (
              <span>
                {RISK_PROFILES.includes(data?.profile.risk_profile as (typeof RISK_PROFILES)[number])
                  ? tRisk(data!.profile.risk_profile as string)
                  : data?.profile.risk_profile ?? ""}
              </span>
            )}
          </dd>
        </div>
      </dl>

      {error ? (
        <p className="text-sm text-error mb-3" role="alert">
          {error === ERR_LOAD_SENTINEL ? t("err_load") : error}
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
              {saving ? t("btn_saving") : t("btn_save")}
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="btn-secondary"
            >
              {t("btn_cancel")}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="btn-secondary"
          >
            {t("btn_edit")}
          </button>
        )}
      </div>

      <div className="border-t pt-6 mb-8">
        <h2 className="text-lg font-semibold mb-1">{t("security_title")}</h2>
        <p className="text-sm text-on-surface-variant mb-4">{t("security_desc")}</p>
        <ChangePasswordForm />
      </div>

      <div className="border-t pt-6">
        <h2 className="text-lg font-semibold mb-1">{t("gdpr_title")}</h2>
        <p className="text-sm text-on-surface-variant mb-5">
          {t("gdpr_desc")}
        </p>

        <div className="space-y-5">
          <div>
            <h3 className="text-sm font-semibold mb-1">{t("export_title")}</h3>
            <p className="text-sm text-on-surface-variant mb-2">
              {t("export_desc")}
            </p>
            <ExportDataButton />
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-1">{t("delete_title")}</h3>
            <p className="text-sm text-on-surface-variant mb-2">
              {t("delete_desc")}
            </p>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="btn-danger"
            >
              {t("btn_delete")}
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
