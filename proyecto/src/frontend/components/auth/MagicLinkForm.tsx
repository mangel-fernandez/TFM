"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import { useAuth } from "@/lib/auth/useAuth"

const ICON_INPUT_CLS =
  "w-full border border-outline-variant bg-surface-container-low rounded-lg py-[11px] pl-10 pr-4 " +
  "font-data-sm text-on-surface outline-none transition-all placeholder:text-outline " +
  "focus:border-accent-terra focus:ring-1 focus:ring-accent-terra/30"

export default function MagicLinkForm() {
  const { signInWithOtp } = useAuth()
  const t = useTranslations("auth.magic_link_form")

  const [email, setEmail] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitting(true)
    try {
      await signInWithOtp({ email })
    } catch {
      // Silenciamos: el mensaje neutro se muestra igualmente.
    } finally {
      setSubmitting(false)
      setSent(true)
    }
  }

  if (sent) {
    return (
      <div
        className="flex items-start gap-3 rounded-lg border border-divider bg-surface-container-low p-4"
        role="status"
      >
        <span className="material-symbols-outlined text-accent-terra text-[20px] mt-0.5">mark_email_read</span>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          {t("msg_success")}
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-stack-sm" noValidate>
      <div className="flex flex-col gap-1">
        <label htmlFor="magic-email" className="label-caps">
          {t("email_label")}
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-outline material-symbols-outlined text-[18px] pointer-events-none">
            mail
          </span>
          <input
            id="magic-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={ICON_INPUT_CLS}
            autoComplete="email"
            placeholder={t("email_placeholder")}
            required
          />
        </div>
      </div>

      <div className="mt-2">
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full py-3 gap-2 disabled:opacity-50"
        >
          {submitting ? (
            t("btn_sending")
          ) : (
            <>
              <span className="material-symbols-outlined text-[18px]">send</span>
              {t("btn_submit")}
            </>
          )}
        </button>
      </div>
    </form>
  )
}
