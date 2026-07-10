import React from "react"
import { MifidBadge } from "@/components/DataBadge"
import { useTranslations } from "next-intl"

export default function TermsPage() {
    const t = useTranslations("legal")

    return (
        <main className="min-h-screen p-6 md:p-8 max-w-4xl mx-auto space-y-10 animate-fade-in relative z-10">
            <header className="border-b border-divider pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline-md text-ink-primary mb-2">
                        {t("terms_title")}
                    </h1>
                    <p className="text-sm text-on-surface-variant flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px]">verified</span>
                        {t("terms_update")}
                    </p>
                </div>
                <MifidBadge />
            </header>

            <div className="space-y-8">
                <section className="space-y-4">
                    <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-accent-terra text-[20px]">handshake</span>
                        {t("terms_s1_title")}
                    </h2>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                        {t("terms_s1_desc")}
                    </p>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-accent-terra text-[20px]">psychology</span>
                        {t("terms_s2_title")}
                    </h2>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                        {t("terms_s2_desc")}
                    </p>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-accent-terra text-[20px]">warning</span>
                        {t("terms_s3_title")}
                    </h2>
                    <div className="card p-5 bg-neutral-warn-subtle border-l-4 border-status-gold shadow-sm">
                        <p className="text-sm text-ink-primary font-medium leading-relaxed">
                            <strong className="block mb-2 text-base">{t("terms_s3_desc_bold")}</strong>
                            {t("terms_s3_desc")}
                        </p>
                    </div>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-accent-terra text-[20px]">copyright</span>
                        {t("terms_s4_title")}
                    </h2>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                        {t("terms_s4_desc")}
                    </p>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-accent-terra text-[20px]">block</span>
                        {t("terms_s5_title")}
                    </h2>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                        {t("terms_s5_desc_intro")}
                    </p>
                    <ul className="list-disc pl-5 text-sm text-on-surface-variant space-y-2 mb-4">
                        <li>{t("terms_s5_li1")}</li>
                        <li>{t("terms_s5_li2")}</li>
                        <li>{t("terms_s5_li3")}</li>
                    </ul>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-accent-terra text-[20px]">balance</span>
                        {t("terms_s6_title")}
                    </h2>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                        {t("terms_s6_desc")}
                    </p>
                </section>
            </div>
        </main>
    )
}
