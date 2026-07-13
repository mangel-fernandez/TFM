"use client"

import React from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"

export default function LoginLink() {
  const t = useTranslations("topbar")
  return (
    <Link href="/login" className="btn-secondary text-sm py-1.5">
      {t("login")}
    </Link>
  )
}
