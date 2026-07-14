"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import Hls from "hls.js"
import { MifidBadge } from "./DataBadge"
import LangSelector from "./topbar/LangSelector"

export default function LandingPage() {
    const t = useTranslations("landing")
    const p = useTranslations("landing.pricing")
    const c = useTranslations("common")
    const videoRef = useRef<HTMLVideoElement>(null)

    useEffect(() => {
        const video = videoRef.current
        if (!video) return

        const videoSrc = "https://stream.mux.com/8wrHPCX2dC3msyYU9ObwqNdm00u3ViXvOSHUMRYSEe5Q.m3u8"

        let hls: Hls | null = null

        if (Hls.isSupported()) {
            hls = new Hls({
                startLevel: 2,
                capLevelToPlayerSize: true
            })
            hls.loadSource(videoSrc)
            hls.attachMedia(video)
        } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
            video.src = videoSrc
        }

        return () => {
            if (hls) {
                hls.destroy()
            }
        }
    }, [])

    return (
        <div className="bg-surface antialiased relative min-h-screen font-body-md overflow-x-hidden text-ink-primary flex flex-col">
            {/* TOP NAVIGATION */}
            <nav className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-8 py-5 border-b border-ink-primary/5">
                <div className="flex items-center gap-3">
                    <svg className="overflow-visible" xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none"
                        stroke="#D97757" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 1 0 0-8c-2 0-4 1.33-6 4Z" />
                    </svg>
                    <div className="flex flex-col justify-center">
                        <span className="font-headline-md font-medium text-xl leading-none text-ink-primary tracking-tight mb-[2px]">AI Portfolio Analyzer</span>
                        <span className="font-body-md font-medium text-xs tracking-wider opacity-60 leading-none mt-0.5">Institutional access</span>
                    </div>
                </div>
                <div className="flex items-center gap-4 md:gap-6 font-body-md text-sm pt-1">
                    <LangSelector isAuthenticated={false} />
                    <a href="#precios" className="relative text-ink-primary font-medium hover:text-accent-terra transition-colors focus:outline-none">
                        {t("nav_pricing")}
                        <span className="absolute -top-2.5 -right-7 text-[8px] font-bold tracking-wide bg-accent-terra text-white rounded px-1 py-[1px] leading-none">
                            {t("nav_pricing_badge")}
                        </span>
                    </a>
                    <Link href="/login" className="text-ink-primary font-medium hover:text-accent-terra transition-colors ml-4 focus:outline-none">
                        {t("login")}
                    </Link>
                    <a href="/?guest=true" className="bg-surface border border-accent-terra/80 shadow-sm rounded-full px-6 py-2 text-sm font-medium text-ink-primary flex items-center gap-2 hover:bg-accent-terra/5 transition-all font-body-md cursor-pointer focus:outline-none">
                        {t("signup")}
                    </a>
                </div>
            </nav>

            <section className="relative w-full flex-1 pt-24 pb-8 px-6 md:px-16 lg:px-24 text-center overflow-hidden flex flex-col justify-center items-center">
                {/* Background HLS Video */}
                <video
                    ref={videoRef}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover z-0 opacity-20"
                />

                {/* Top fade to BEIGE/Surface */}
                <div className="absolute top-0 left-0 right-0 z-[1] pointer-events-none"
                    style={{ height: '250px', background: 'linear-gradient(to bottom, var(--c-surface), transparent)' }}></div>
                {/* Bottom fade to BEIGE/Surface */}
                <div className="absolute bottom-0 left-0 right-0 z-[1] pointer-events-none"
                    style={{ height: '250px', background: 'linear-gradient(to top, var(--c-surface), transparent)' }}></div>

                {/* Content */}
                <div className="relative z-10 pt-12 md:pt-4 w-full">
                    {/* Badge Notification */}
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-terra/30 bg-accent-terra/10 text-accent-terra text-[11px] md:text-sm font-medium mb-6 backdrop-blur-sm -mt-6">
                        <span className="w-2 h-2 rounded-full bg-accent-terra animate-pulse shadow-[0_0_8px_rgba(217,119,87,0.8)]"></span>
                        {t("badge_new")}
                    </div>

                    <h2 className="text-4xl md:text-5xl lg:text-[68px] font-display-lg font-medium text-ink-primary tracking-tight leading-[1.05] max-w-4xl mx-auto mb-6 drop-shadow-[0_4px_24px_rgba(252,249,239,0.8)]">
                        {t("title")}
                    </h2>
                    <p className="opacity-70 font-body-lg text-[15px] md:text-[17px] max-w-2xl mx-auto mb-10 drop-shadow-[0_2px_12px_rgba(252,249,239,0.8)] leading-relaxed font-medium">
                        {t("subtitle")}
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 md:gap-6 mb-16 md:mb-20">
                        {/* Primary CTA Ghost */}
                        <a href="/?guest=true" className="w-full sm:w-auto justify-center bg-white/5 backdrop-blur-sm border border-accent-terra/60 text-ink-primary rounded-full px-6 py-2.5 text-sm md:text-[15px] font-medium flex items-center gap-2 hover:bg-white/20 transition-all font-body-md shadow-sm">
                            {t("cta_primary")}
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M7 17L17 7" />
                                <path d="M7 7h10v10" />
                            </svg>
                        </a>
                        {/* Secondary CTA Solid */}
                        <Link href="/portfolio" className="w-full sm:w-auto justify-center bg-accent-terra border border-accent-terra text-white rounded-full px-6 py-2.5 text-sm md:text-[15px] font-medium flex items-center gap-2 hover:opacity-90 transition-opacity font-body-md shadow-lg shadow-accent-terra/20">
                            {t("cta_secondary")}
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M7 17L17 7" />
                                <path d="M7 7h10v10" />
                            </svg>
                        </Link>
                    </div>

                    <div className="max-w-[1100px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 text-left relative z-20">
                        {/* Card 1 */}
                        <div className="bg-white/5 backdrop-blur-sm border border-ink-primary/10 p-8 pt-9 rounded-3xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                            <div className="w-12 h-12 bg-accent-terra/10 text-accent-terra rounded-2xl flex items-center justify-center mb-6">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 14 4-4" /><path d="M3.34 19a10 10 0 1 1 17.32 0" /></svg>
                            </div>
                            <h3 className="font-headline-md text-xl font-semibold text-ink-primary mb-3">{t("card1_title")}</h3>
                            <p className="font-body-md text-sm opacity-70 leading-[1.6]">
                                {t("card1_desc")}
                            </p>
                        </div>
                        {/* Card 2 */}
                        <div className="bg-white/5 backdrop-blur-sm border border-ink-primary/10 p-8 pt-9 rounded-3xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
                            <div className="absolute -right-6 -top-6 w-32 h-32 bg-accent-terra/10 rounded-full blur-[40px]"></div>
                            <div className="w-12 h-12 bg-accent-terra/10 text-accent-terra rounded-2xl flex items-center justify-center mb-6 relative">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83" /><path d="M22 12A10 10 0 0 0 12 2v10z" /></svg>
                            </div>
                            <h3 className="font-headline-md text-xl font-semibold text-ink-primary mb-3 relative">{t("card2_title")}</h3>
                            <p className="font-body-md text-sm opacity-70 leading-[1.6] relative">
                                {t("card2_desc")}
                            </p>
                        </div>
                        {/* Card 3 */}
                        <div className="bg-white/5 backdrop-blur-sm border border-ink-primary/10 p-8 pt-9 rounded-3xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                            <div className="w-12 h-12 bg-accent-terra/10 text-accent-terra rounded-2xl flex items-center justify-center mb-6">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
                            </div>
                            <h3 className="font-headline-md text-xl font-semibold text-ink-primary mb-3">{t("card3_title")}</h3>
                            <p className="font-body-md text-sm opacity-70 leading-[1.6]">
                                {t("card3_desc")}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Pricing / Licencias */}
            <section id="precios" className="relative w-full px-6 md:px-16 lg:px-24 py-20 md:py-28 bg-surface-container-low">
                <div className="max-w-2xl mx-auto text-center mb-14">
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-terra/30 bg-accent-terra/10 text-accent-terra text-[11px] md:text-xs font-semibold uppercase tracking-wider mb-6">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-terra"></span>
                        {p("eyebrow")}
                    </span>
                    <h2 className="text-3xl md:text-4xl font-display-lg font-medium text-ink-primary tracking-tight leading-[1.12] mb-4">
                        {p("title")}
                    </h2>
                    <p className="opacity-70 font-body-md text-[15px] leading-relaxed">
                        {p("subtitle")}
                    </p>
                </div>

                <div className="max-w-[1100px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 items-stretch text-left">
                    {/* Invitado */}
                    <div className="flex flex-col bg-surface border border-ink-primary/10 p-8 rounded-3xl">
                        <span className="label-caps opacity-60 mb-4">{p("guest_name")}</span>
                        <div className="flex items-baseline gap-1.5 mb-2">
                            <span className="font-headline-md text-3xl font-semibold text-ink-primary">€0</span>
                            <span className="opacity-50 text-xs">{p("guest_period")}</span>
                        </div>
                        <p className="opacity-70 font-body-md text-sm leading-relaxed mb-6 min-h-[40px]">{p("guest_desc")}</p>
                        <ul className="space-y-2.5 mb-8 flex-1">
                            {["guest_feat_1", "guest_feat_2", "guest_feat_3", "guest_feat_4"].map((k) => (
                                <li key={k} className="flex items-start gap-2.5 text-sm">
                                    <span className="material-symbols-outlined text-[18px] text-positive">check</span>
                                    <span>{p(k)}</span>
                                </li>
                            ))}
                            {["guest_missing_1", "guest_missing_2", "guest_missing_3"].map((k) => (
                                <li key={k} className="flex items-start gap-2.5 text-sm opacity-40">
                                    <span className="material-symbols-outlined text-[18px]">remove</span>
                                    <span>{p(k)}</span>
                                </li>
                            ))}
                        </ul>
                        <a href="/?guest=true" className="text-center border border-accent-terra/60 text-ink-primary rounded-full px-6 py-2.5 text-sm font-medium hover:bg-accent-terra/5 transition-all">
                            {p("guest_cta")}
                        </a>
                    </div>

                    {/* Premium (actual) */}
                    <div className="relative flex flex-col bg-surface border-2 border-accent-terra p-8 rounded-3xl shadow-xl shadow-accent-terra/10">
                        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent-terra text-white text-[10px] font-bold uppercase tracking-wider px-4 py-1 rounded-full whitespace-nowrap">
                            {p("premium_badge")}
                        </span>
                        <span className="label-caps opacity-60 mb-4">{p("premium_name")}</span>
                        <div className="flex items-baseline gap-1.5 mb-2">
                            <span className="font-headline-md text-3xl font-semibold text-ink-primary">€0</span>
                            <span className="opacity-50 text-xs">{p("premium_period")}</span>
                        </div>
                        <p className="opacity-70 font-body-md text-sm leading-relaxed mb-6 min-h-[40px]">{p("premium_desc")}</p>
                        <ul className="space-y-2.5 mb-8 flex-1">
                            {["premium_feat_1", "premium_feat_2", "premium_feat_3", "premium_feat_4", "premium_feat_5", "premium_feat_6"].map((k) => (
                                <li key={k} className="flex items-start gap-2.5 text-sm">
                                    <span className="material-symbols-outlined text-[18px] text-positive">check</span>
                                    <span>{p(k)}</span>
                                </li>
                            ))}
                        </ul>
                        <Link href="/signup" className="text-center bg-ink-primary text-paper-base rounded-full px-6 py-2.5 text-sm font-semibold hover:opacity-90 transition-opacity">
                            {p("premium_cta")}
                        </Link>
                    </div>

                    {/* Avanzado (futuro) */}
                    <div className="relative flex flex-col bg-surface-container border border-ink-primary/10 p-8 rounded-3xl opacity-90">
                        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-surface-dim text-on-surface-variant text-[10px] font-bold uppercase tracking-wider px-4 py-1 rounded-full whitespace-nowrap">
                            {p("advanced_badge")}
                        </span>
                        <span className="label-caps opacity-60 mb-4">{p("advanced_name")}</span>
                        <div className="flex items-baseline gap-1.5 mb-2">
                            <span className="font-headline-md text-3xl font-semibold opacity-40">€ – –</span>
                            <span className="opacity-40 text-xs">{p("advanced_period")}</span>
                        </div>
                        <p className="opacity-70 font-body-md text-sm leading-relaxed mb-6 min-h-[40px]">{p("advanced_desc")}</p>
                        <ul className="space-y-2.5 mb-8 flex-1">
                            <li className="flex items-start gap-2.5 text-sm">
                                <span className="material-symbols-outlined text-[18px] text-accent-terra">check</span>
                                <span>{p("advanced_feat_all")}</span>
                            </li>
                            <li className="pt-2 mt-1 border-t border-dashed border-ink-primary/15 label-caps opacity-50 text-[11px]">
                                {p("advanced_divider")}
                            </li>
                            {["advanced_feat_1", "advanced_feat_2"].map((k) => (
                                <li key={k} className="flex items-start gap-2.5 text-sm">
                                    <span className="material-symbols-outlined text-[18px] text-accent-terra">check</span>
                                    <span>{p(k)}</span>
                                </li>
                            ))}
                        </ul>
                        <span className="text-center bg-surface-dim text-on-surface-variant rounded-full px-6 py-2.5 text-sm font-medium cursor-not-allowed">
                            {p("advanced_cta")}
                        </span>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <div className="px-6 md:px-8 h-16 border-t border-ink-primary/10 flex flex-col sm:flex-row items-center justify-between gap-4 relative z-20 bg-surface w-full mt-auto">
                <div className="flex flex-col sm:flex-row items-center gap-3">
                    <p className="opacity-50 font-body-md font-medium text-[11px] leading-none uppercase tracking-wider text-center sm:text-left flex items-center" dangerouslySetInnerHTML={{ __html: t("copyright") }}>
                    </p>
                    <div className="flex items-center gap-1.5 sm:border-l border-ink-primary/20 sm:pl-3 text-status-gold leading-none" title={t("eu_ai_act")}>
                        <span className="material-symbols-outlined text-[16px]">psychology</span>
                        <span className="text-[11px] uppercase font-bold tracking-wider">{t("ia_badge")}</span>
                    </div>
                </div>
                <div className="flex flex-wrap justify-center sm:justify-end items-center gap-4 sm:gap-4">
                    <Link href="/privacy" className="opacity-50 hover:text-accent-terra hover:opacity-100 font-body-md font-medium text-[11px] leading-none uppercase tracking-wider transition-all flex items-center">{c("footer_privacy")}</Link>
                    <Link href="/terms" className="opacity-50 hover:text-accent-terra hover:opacity-100 font-body-md font-medium text-[11px] leading-none uppercase tracking-wider transition-all flex items-center">{c("footer_terms")}</Link>

                    <div className="hidden sm:flex items-center gap-2 -ml-2">
                        <div className="w-[1px] h-3 bg-ink-primary/20"></div>
                        <div className="transform scale-90 sm:scale-[0.80] origin-left opacity-80 flex items-center">
                            <MifidBadge />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
