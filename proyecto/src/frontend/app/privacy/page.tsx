import React from "react"
import { MifidBadge } from "@/components/DataBadge"
import { useTranslations } from "next-intl"

export default function PrivacyPage() {
  const t = useTranslations("legal")

  return (
    <main className="min-h-screen p-6 md:p-8 max-w-4xl mx-auto space-y-10 animate-fade-in relative z-10">
      <header className="border-b border-divider pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline-md text-ink-primary mb-2">
            {t("privacy_title")}
          </h1>
          <p className="text-sm text-on-surface-variant flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">update</span>
            {t("privacy_update")}
          </p>
        </div>
        <MifidBadge />
      </header>

      <div className="space-y-8">
        <section className="space-y-4">
          <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-accent-terra text-[20px]">gavel</span>
            {t("priv_s1_title")}
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {t("priv_s1_desc")}
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-accent-terra text-[20px]">database</span>
            {t("priv_s2_title")}
          </h2>
          <ul className="list-disc pl-5 text-sm text-on-surface-variant space-y-3 leading-relaxed">
            <li>{t("priv_s2_li1")}</li>
            <li>{t("priv_s2_li2")}</li>
            <li>{t("priv_s2_li3")}</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-accent-terra text-[20px]">lock</span>
            {t("priv_s3_title")}
          </h2>
          <div className="card p-5 bg-surface-container border-l-4 border-status-info/40 shadow-sm">
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {t("priv_s3_desc")}
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-accent-terra text-[20px]">person_check</span>
            {t("priv_s4_title")}
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {t("priv_s4_desc")}
          </p>
          <ul className="list-disc pl-5 text-sm text-on-surface-variant space-y-2 mb-4">
            <li>{t("priv_s4_li1")}</li>
            <li>{t("priv_s4_li2")}</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-accent-terra text-[20px]">cookie</span>
            {t("priv_s5_title")}
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {t("priv_s5_desc")}
          </p>
        </section>
      </div>
    </main>
  )
}
