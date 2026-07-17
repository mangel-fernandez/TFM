"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import Hls from "hls.js"
import { MifidBadge } from "./DataBadge"
import LangSelector from "./topbar/LangSelector"

export default function LandingPage() {
    const t = useTranslations("landing")
    const f = useTranslations("landing.features")
    const ia = useTranslations("landing.ia")
    const mk = useTranslations("landing.markets")
    const hw = useTranslations("landing.howitworks")
    const ab = useTranslations("landing.about")
    const p = useTranslations("landing.pricing")
    const c = useTranslations("common")
    const videoRef = useRef<HTMLVideoElement>(null)
    const [scrolled, setScrolled] = useState(false)

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 40)
        onScroll()
        window.addEventListener("scroll", onScroll, { passive: true })
        return () => window.removeEventListener("scroll", onScroll)
    }, [])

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
        <div id="top" className="bg-surface antialiased relative min-h-screen font-body-md overflow-x-hidden text-ink-primary flex flex-col">
            {/* TOP NAVIGATION */}
            <nav
                className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-8 py-5 border-b backdrop-blur-md transition-[background-color,box-shadow,border-color] duration-300"
                style={{
                    background: scrolled ? "var(--c-nav-scrolled)" : "var(--c-nav-idle)",
                    borderColor: scrolled ? "var(--c-divider)" : "transparent",
                    boxShadow: scrolled ? "0 4px 20px -8px rgba(0, 0, 0, 0.12)" : "none",
                }}
            >
                <a href="#top" title={t("nav_home")} className="flex items-center gap-3 rounded-lg -m-1 p-1 hover:bg-ink-primary/5 transition-colors focus:outline-none">
                    <svg className="overflow-visible" xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none"
                        stroke="#D97757" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 1 0 0-8c-2 0-4 1.33-6 4Z" />
                    </svg>
                    <div className="flex flex-col justify-center">
                        <span className="font-headline-md font-medium text-xl leading-none text-ink-primary tracking-tight mb-[2px]">AI Portfolio Analyzer</span>
                        <span className="font-body-md font-medium text-xs tracking-wider opacity-60 leading-none mt-0.5">Institutional access</span>
                    </div>
                </a>
                <div className="flex items-center gap-4 md:gap-6 font-body-md text-sm pt-1">
                    <LangSelector isAuthenticated={false} />
                    <div className="hidden lg:flex items-center gap-6">
                        <a href="#caracteristicas" className="text-ink-primary font-medium hover:text-accent-terra transition-colors focus:outline-none">
                            {t("nav_features")}
                        </a>
                        <a href="#ia" className="text-ink-primary font-medium hover:text-accent-terra transition-colors focus:outline-none">
                            {t("nav_ia")}
                        </a>
                        <a href="#mercados" className="text-ink-primary font-medium hover:text-accent-terra transition-colors focus:outline-none">
                            {t("nav_markets")}
                        </a>
                        <a href="#como-funciona" className="text-ink-primary font-medium hover:text-accent-terra transition-colors focus:outline-none">
                            {t("nav_how")}
                        </a>
                        <a href="#precios" className="relative text-ink-primary font-medium hover:text-accent-terra transition-colors focus:outline-none">
                            {t("nav_pricing")}
                            <span className="absolute -top-2.5 -right-7 text-[8px] font-bold tracking-wide bg-accent-terra text-white rounded px-1 py-[1px] leading-none">
                                {t("nav_pricing_badge")}
                            </span>
                        </a>
                        <a href="#acerca-de" className="text-ink-primary font-medium hover:text-accent-terra transition-colors focus:outline-none">
                            {t("nav_about")}
                        </a>
                    </div>
                    <Link href="/login" className="text-ink-primary font-medium hover:text-accent-terra transition-colors ml-4 focus:outline-none">
                        {t("login")}
                    </Link>
                    {/* <a> deliberado (no <Link>): app/page.tsx solo lee ?guest=true
                        al montar — el modo invitado necesita recarga completa. */}
                    {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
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
                        {/* <a> deliberado: el modo invitado requiere recarga completa (ver nav) */}
                        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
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

            {/* Características */}
            <section id="caracteristicas" className="relative w-full px-6 md:px-16 lg:px-24 py-20 md:py-28">
                <div className="max-w-2xl mx-auto text-center mb-14">
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-terra/30 bg-accent-terra/10 text-accent-terra text-[11px] md:text-xs font-semibold uppercase tracking-wider mb-6">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-terra"></span>
                        {f("eyebrow")}
                    </span>
                    <h2 className="text-3xl md:text-4xl font-display-lg font-medium text-ink-primary tracking-tight leading-[1.12] mb-4">
                        {f("title")}
                    </h2>
                    <p className="opacity-70 font-body-md text-[15px] leading-relaxed">
                        {f("subtitle")}
                    </p>
                </div>

                <div className="max-w-[1100px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left">
                    {[
                        { icon: "account_balance_wallet", title: f("f1_title"), desc: f("f1_desc") },
                        { icon: "shield", title: f("f2_title"), desc: f("f2_desc"), tag: f("f2_tag") },
                        { icon: "bolt", title: f("f3_title"), desc: f("f3_desc") },
                        { icon: "balance", title: f("f4_title"), desc: f("f4_desc") },
                        { icon: "monitoring", title: f("f5_title"), desc: f("f5_desc") },
                        { icon: "auto_awesome", title: f("f6_title"), desc: f("f6_desc"), tag: f("f6_tag") },
                        { icon: "compare_arrows", title: f("f7_title"), desc: f("f7_desc") },
                        { icon: "feed", title: f("f8_title"), desc: f("f8_desc") },
                    ].map((item, i) => (
                        <div key={i} className="bg-surface-container-low border border-ink-primary/10 rounded-3xl p-6 hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
                            <div className="w-11 h-11 bg-accent-terra/10 text-accent-terra rounded-xl flex items-center justify-center mb-4">
                                <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                            </div>
                            <h3 className="font-headline-md text-[15.5px] font-semibold text-ink-primary mb-2">{item.title}</h3>
                            <p className="font-body-md text-xs opacity-70 leading-relaxed">{item.desc}</p>
                            {item.tag && (
                                <span className="inline-block mt-3 text-[9.5px] font-bold uppercase tracking-wide text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                                    {item.tag}
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            </section>

            {/* IA */}
            <section id="ia" className="relative w-full px-6 md:px-16 lg:px-24 py-20 md:py-28 bg-surface-container-low">
                <div className="max-w-[1100px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                    <div className="text-left">
                        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-terra/30 bg-accent-terra/10 text-accent-terra text-[11px] md:text-xs font-semibold uppercase tracking-wider mb-6">
                            <span className="w-1.5 h-1.5 rounded-full bg-accent-terra"></span>
                            {ia("eyebrow")}
                        </span>
                        <h2 className="text-3xl md:text-4xl font-display-lg font-medium text-ink-primary tracking-tight leading-[1.14] mb-4">
                            {ia("title")}
                        </h2>
                        <p className="opacity-70 font-body-md text-[15px] leading-relaxed mb-8">
                            {ia("lead")}
                        </p>

                        <div className="space-y-5 mb-8">
                            {[
                                { icon: "construction", title: ia("feat1_title"), desc: ia("feat1_desc") },
                                { icon: "bolt", title: ia("feat2_title"), desc: ia("feat2_desc") },
                                { icon: "tune", title: ia("feat3_title"), desc: ia("feat3_desc") },
                            ].map((item, i) => (
                                <div key={i} className="flex gap-3.5 items-start">
                                    <div className="shrink-0 w-8 h-8 bg-accent-terra/10 text-accent-terra rounded-lg flex items-center justify-center">
                                        <span className="material-symbols-outlined text-[16px]">{item.icon}</span>
                                    </div>
                                    <div>
                                        <h4 className="font-headline-md text-sm font-semibold text-ink-primary mb-0.5">{item.title}</h4>
                                        <p className="font-body-md text-xs opacity-70 leading-relaxed">{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-on-surface-variant bg-surface-container px-3.5 py-1.5 rounded-full">
                            <span className="material-symbols-outlined text-[14px]">lock</span>
                            {ia("gate_note")}
                        </span>
                    </div>

                    <div className="bg-surface border border-ink-primary/10 rounded-3xl p-4 shadow-xl shadow-ink-primary/5">
                        <div className="flex items-center gap-2 px-2 pb-3 mb-3 border-b border-divider text-sm font-bold text-ink-primary">
                            <span className="material-symbols-outlined text-[16px] text-accent-terra">auto_awesome</span>
                            {t("nav_ia")}
                        </div>
                        <div className="space-y-2.5">
                            <div className="flex justify-end">
                                <div className="max-w-[82%] bg-accent-terra text-white text-xs rounded-2xl rounded-br-sm px-3.5 py-2.5">{ia("chat_user1")}</div>
                            </div>
                            <p className="text-[10px] text-on-surface-variant/70 pl-1">{ia("chat_tool")}</p>
                            <div className="flex justify-start">
                                <div className="max-w-[82%] bg-surface-container border border-divider/50 text-ink-primary text-xs rounded-2xl rounded-bl-sm px-3.5 py-2.5 leading-relaxed">{ia("chat_bot1")}</div>
                            </div>
                            <div className="flex justify-end">
                                <div className="max-w-[82%] bg-accent-terra text-white text-xs rounded-2xl rounded-br-sm px-3.5 py-2.5">{ia("chat_user2")}</div>
                            </div>
                            <div className="flex justify-start">
                                <div className="max-w-[82%] bg-surface-container border border-divider/50 text-ink-primary text-xs rounded-2xl rounded-bl-sm px-3.5 py-2.5 leading-relaxed">{ia("chat_bot2")}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Mercados */}
            <section id="mercados" className="relative w-full px-6 md:px-16 lg:px-24 py-20 md:py-28">
                <div className="max-w-2xl mx-auto text-center mb-12">
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-terra/30 bg-accent-terra/10 text-accent-terra text-[11px] md:text-xs font-semibold uppercase tracking-wider mb-6">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-terra"></span>
                        {mk("eyebrow")}
                    </span>
                    <h2 className="text-3xl md:text-4xl font-display-lg font-medium text-ink-primary tracking-tight leading-[1.12] mb-4">
                        {mk("title")}
                    </h2>
                    <p className="opacity-70 font-body-md text-[15px] leading-relaxed">
                        {mk("subtitle")}
                    </p>
                </div>

                <div className="max-w-[900px] mx-auto bg-surface-container-low border border-ink-primary/10 rounded-3xl p-6 shadow-lg shadow-ink-primary/5 mb-4">
                    <div className="flex items-center justify-between mb-5">
                        <div className="flex gap-2">
                            <span className="text-[11px] font-bold tracking-wide px-3.5 py-1.5 rounded-full bg-accent-terra text-white">{mk("tab1")}</span>
                            <span className="text-[11px] font-bold tracking-wide px-3.5 py-1.5 rounded-full bg-surface-container text-on-surface-variant">{mk("tab2")}</span>
                            <span className="text-[11px] font-bold tracking-wide px-3.5 py-1.5 rounded-full bg-surface-container text-on-surface-variant">{mk("tab3")}</span>
                        </div>
                        <span className="text-[10px] uppercase tracking-wide font-semibold opacity-40">{mk("example_label")}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        {[
                            { sym: "SPY", name: "S&P 500 (proxy ETF)", chg: "+0.8%", up: true },
                            { sym: "QQQ", name: "Nasdaq 100 (proxy ETF)", chg: "+1.2%", up: true },
                            { sym: "BTC", name: "Bitcoin", chg: "-2.1%", up: false },
                        ].map((tk) => (
                            <div key={tk.sym} className="bg-surface border border-ink-primary/10 rounded-2xl p-4">
                                <div className="flex justify-between items-baseline mb-1.5">
                                    <span className="font-data-sm text-data-sm font-bold">{tk.sym}</span>
                                    <span className={`text-xs font-bold ${tk.up ? "text-positive" : "text-accent-terra"}`}>
                                        {tk.up ? "▲" : "▼"} {tk.chg}
                                    </span>
                                </div>
                                <p className="text-[10px] text-on-surface-variant mb-2">{tk.name}</p>
                                <div className="flex items-end gap-[3px] h-6">
                                    {(tk.up ? [40, 55, 45, 65, 60, 80, 90] : [90, 75, 65, 55, 50, 40, 35]).map((h, idx) => (
                                        <div
                                            key={idx}
                                            className={`flex-1 rounded-sm ${tk.up ? "bg-positive/50" : "bg-accent-terra/50"}`}
                                            style={{ height: `${h}%` }}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="text-center">
                    <p className="text-[11px] uppercase tracking-wide font-semibold opacity-40 mb-4">{mk("sources_label")}</p>
                    <div className="flex flex-wrap justify-center gap-8">
                        {[
                            { n: mk("source1_name"), d: mk("source1_desc") },
                            { n: mk("source2_name"), d: mk("source2_desc") },
                            { n: mk("source3_name"), d: mk("source3_desc") },
                        ].map((s) => (
                            <div key={s.n} className="flex flex-col items-center gap-1">
                                <span className="font-headline-md text-sm font-bold">{s.n}</span>
                                <span className="text-[11px] opacity-60">{s.d}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Cómo funciona */}
            <section id="como-funciona" className="relative w-full px-6 md:px-16 lg:px-24 py-20 md:py-28 bg-surface-container-low">
                <div className="max-w-2xl mx-auto text-center mb-14">
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-terra/30 bg-accent-terra/10 text-accent-terra text-[11px] md:text-xs font-semibold uppercase tracking-wider mb-6">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-terra"></span>
                        {hw("eyebrow")}
                    </span>
                    <h2 className="text-3xl md:text-4xl font-display-lg font-medium text-ink-primary tracking-tight leading-[1.12] mb-4">
                        {hw("title")}
                    </h2>
                    <p className="opacity-70 font-body-md text-[15px] leading-relaxed">
                        {hw("subtitle")}
                    </p>
                </div>

                <div className="max-w-[1100px] mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {[
                        { title: hw("step1_title"), desc: hw("step1_desc"), tag: hw("step1_tag") },
                        { title: hw("step2_title"), desc: hw("step2_desc") },
                        { title: hw("step3_title"), desc: hw("step3_desc") },
                        { title: hw("step4_title"), desc: hw("step4_desc"), tag: hw("step4_tag") },
                    ].map((step, i) => (
                        <div key={i} className="text-left">
                            <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-base mb-4 ${i === 0 ? "bg-accent-terra text-white" : "bg-surface border-2 border-accent-terra/50 text-accent-terra"}`}>
                                {i + 1}
                            </div>
                            <h3 className="font-headline-md text-[15.5px] font-semibold text-ink-primary mb-2">{step.title}</h3>
                            <p className="font-body-md text-xs opacity-70 leading-relaxed">{step.desc}</p>
                            {step.tag && (
                                <span className="inline-block mt-3 text-[9.5px] font-bold uppercase tracking-wide text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                                    {step.tag}
                                </span>
                            )}
                        </div>
                    ))}
                </div>

                <div className="text-center mt-14">
                    {/* <a> deliberado: el modo invitado requiere recarga completa (ver nav) */}
                    {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                    <a href="/?guest=true" className="inline-flex items-center gap-2 bg-accent-terra text-white rounded-full px-7 py-3 text-sm font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-accent-terra/20">
                        {hw("cta")}
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M7 17L17 7" /><path d="M7 7h10v10" />
                        </svg>
                    </a>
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
                        {/* <a> deliberado: el modo invitado requiere recarga completa (ver nav) */}
                        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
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

            {/* Acerca de */}
            <section id="acerca-de" className="relative w-full px-6 md:px-16 lg:px-24 py-20 md:py-28 text-center">
                <div className="max-w-2xl mx-auto">
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-terra/30 bg-accent-terra/10 text-accent-terra text-[11px] md:text-xs font-semibold uppercase tracking-wider mb-6">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-terra"></span>
                        {ab("eyebrow")}
                    </span>
                    <h2 className="text-3xl md:text-4xl font-display-lg font-medium text-ink-primary tracking-tight leading-[1.16] mb-6">
                        {ab("title")}
                    </h2>
                    <p className="opacity-70 font-body-md text-[15.5px] leading-relaxed mb-12">
                        {ab("lead")}
                    </p>
                </div>

                <div className="max-w-[1100px] mx-auto grid grid-cols-1 sm:grid-cols-3 gap-5 text-left mb-11">
                    {[
                        { icon: "search", title: ab("pillar1_title"), desc: ab("pillar1_desc") },
                        { icon: "straighten", title: ab("pillar2_title"), desc: ab("pillar2_desc") },
                        { icon: "handshake", title: ab("pillar3_title"), desc: ab("pillar3_desc") },
                    ].map((item, i) => (
                        <div key={i} className="bg-surface-container-low border border-ink-primary/10 rounded-2xl p-6">
                            <div className="w-9 h-9 bg-accent-terra/10 text-accent-terra rounded-lg flex items-center justify-center mb-3.5">
                                <span className="material-symbols-outlined text-[17px]">{item.icon}</span>
                            </div>
                            <h4 className="font-headline-md text-sm font-semibold text-ink-primary mb-1.5">{item.title}</h4>
                            <p className="font-body-md text-xs opacity-70 leading-relaxed">{item.desc}</p>
                        </div>
                    ))}
                </div>

                <div className="max-w-[700px] mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs text-on-surface-variant border-t border-divider pt-6">
                    <span>{ab("compliance_mifid")}</span>
                    <span className="opacity-40">·</span>
                    <span>{ab("compliance_ai_act")}</span>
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
