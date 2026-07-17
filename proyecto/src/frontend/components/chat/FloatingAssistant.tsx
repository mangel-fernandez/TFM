"use client"

import { useState, useRef, useEffect } from "react"
import { api } from "@/lib/api"
import { chatStream } from "@/lib/chat-stream"
import { useTranslations } from "next-intl"
import { useAuth } from "@/lib/auth"
import Link from "next/link"

interface Message {
    role: "user" | "assistant"
    content: string
}

export default function FloatingAssistant() {
    const { user } = useAuth()
    const [isOpen, setIsOpen] = useState(false)
    const [isExpanded, setIsExpanded] = useState(false)
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState("")
    const [loading, setLoading] = useState(false)
    const [toolLabel, setToolLabel] = useState<string | null>(null)
    const [toolHistory, setToolHistory] = useState<string[]>([])
    const [elapsed, setElapsed] = useState(0)
    const t = useTranslations("floating_assistant")

    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
    const bottomRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (isOpen) {
            bottomRef.current?.scrollIntoView({ behavior: "smooth" })
        }
    }, [messages, loading, toolLabel, isOpen])

    const appendToAssistant = (text: string) => {
        setMessages((prev) => {
            const next = [...prev]
            const last = next[next.length - 1]
            if (last && last.role === "assistant") {
                next[next.length - 1] = { ...last, content: last.content + text }
            }
            return next
        })
    }

    const send = async () => {
        if (!input.trim() || loading) return
        const userMsg: Message = { role: "user", content: input }
        const history = messages.map((m) => ({ role: m.role, content: m.content }))
        setMessages((prev) => [...prev, userMsg, { role: "assistant", content: "" }])
        setInput("")
        setLoading(true)
        setToolLabel(null)
        setToolHistory([])
        setElapsed(0)
        const t0 = Date.now()
        timerRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000)

        try {
            await chatStream(userMsg.content, history, {
                onDelta: (text) => {
                    setToolLabel(null)
                    appendToAssistant(text)
                },
                onTool: (_name, label) => {
                    setToolLabel((prev) => {
                        if (prev) setToolHistory((h) => [...h, prev])
                        return label
                    })
                },
                onError: (message) => {
                    setToolLabel(null)
                    appendToAssistant(message)
                },
                onDone: () => setToolLabel(null),
            })
        } catch {
            try {
                const data = await api.chatSend(userMsg.content, history)
                setMessages((prev) => {
                    const next = [...prev]
                    next[next.length - 1] = { role: "assistant", content: data.reply }
                    return next
                })
            } catch (e) {
                setMessages((prev) => {
                    const next = [...prev]
                    next[next.length - 1] = {
                        role: "assistant",
                        content: e instanceof Error ? e.message : "Error al conectar con el asistente",
                    }
                    return next
                })
            }
        } finally {
            if (timerRef.current) clearInterval(timerRef.current)
            setToolLabel(null)
            setToolHistory([])
            setElapsed(0)
            setLoading(false)
        }
    }

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end pointer-events-none">

            {/* Ventana Flotante */}
            <div
                className={`mb-4 max-w-[calc(100vw-3rem)] max-h-[calc(100vh-8rem)] bg-paper-base shadow-2xl rounded-2xl border border-divider/50 flex flex-col shadow-ink-primary/10 transition-all duration-300 origin-bottom-right pointer-events-auto ${isOpen ? "scale-100 opacity-100" : "scale-50 opacity-0 !pointer-events-none"} ${isExpanded ? "w-[750px] h-[80vh]" : "w-[380px] h-[550px]"}`}
            >
                <header className="px-5 py-3 border-b border-divider flex items-center justify-between rounded-t-2xl bg-surface-container/60 shrink-0">
                    <div>
                        <h3 className="font-headline-md text-ink-primary text-[15px] font-bold flex items-center gap-2">
                            <span className="material-symbols-outlined text-accent-terra opacity-90 text-[18px]">auto_awesome</span>
                            {t("title")}
                        </h3>
                        <p className="-mt-0.5 text-[11px] text-on-surface-variant font-medium">{t("subtitle")}</p>
                    </div>

                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="w-8 h-8 rounded-full hover:bg-black/5 flex items-center justify-center text-on-surface-variant transition-colors"
                            title={isExpanded ? t("tooltip_shrink") : t("tooltip_expand")}
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                {isExpanded ? "close_fullscreen" : "open_in_full"}
                            </span>
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.length === 0 && (
                        <div className="p-4 border border-divider/50 bg-surface-container rounded-xl">
                            <p className="font-body-md text-sm font-medium text-ink-primary mb-3">{t("question_prompt")}</p>
                            <ul className="space-y-2">
                                {[
                                    t("suggestion_1"),
                                    t("suggestion_2"),
                                ].map((suggestion) => (
                                    <li key={suggestion}>
                                        <button
                                            onClick={() => setInput(suggestion)}
                                            className="text-left font-body-md text-xs text-on-surface-variant transition-colors hover:text-accent-terra block w-full bg-paper-base border border-divider/50 p-2 rounded-lg"
                                        >
                                            {suggestion}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {messages
                        .filter((m) => m.content !== "")
                        .map((m, i) => (
                            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                                <div
                                    data-ai-generated={m.role === "assistant" ? "true" : undefined}
                                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${m.role === "user"
                                        ? "bg-accent-terra text-white rounded-br-sm"
                                        : "bg-surface-container border border-divider/50 text-ink-primary rounded-bl-sm shadow-sm"
                                        }`}
                                >
                                    {m.content}
                                </div>
                            </div>
                        ))}
                    {loading && (
                        <div className="flex justify-start">
                            <div className="rounded-2xl bg-surface-container border border-divider/50 rounded-bl-sm shadow-sm px-4 py-3 text-sm text-on-surface-variant space-y-1.5 min-w-[140px]">
                                {toolHistory.length > 0 && (
                                    <div className="space-y-1 text-[11px] text-on-surface-variant/80 mb-2">
                                        {toolHistory.map((step, i) => (
                                            <span key={i} className="flex items-center gap-1.5 tracking-tight">
                                                <span className="text-positive text-[10px]">●</span> {step}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {toolLabel ? (
                                    <span className="inline-flex items-center gap-2">
                                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-terra" />
                                        {toolLabel}
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-2 font-medium">
                                        <span className="inline-flex gap-1">
                                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-primary/40 [animation-delay:0ms]" />
                                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-primary/60 [animation-delay:150ms]" />
                                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-primary/80 [animation-delay:300ms]" />
                                        </span>
                                        <span className="animate-pulse">{t("loading_analyzing")}</span>
                                    </span>
                                )}
                                {elapsed >= 5 && (
                                    <p className="text-[10px] text-on-surface-variant/50 ml-1">{elapsed}s</p>
                                )}
                            </div>
                        </div>
                    )}
                    <div ref={bottomRef} className="h-1" />
                </div>

                <div className="p-4 border-t border-divider bg-paper-base rounded-b-2xl shrink-0">
                    {!user ? (
                        <div className="text-center py-2">
                            <p className="text-sm font-medium text-ink-primary mb-2 flex items-center justify-center gap-2">
                                <span className="material-symbols-outlined text-[16px] text-status-gold">workspace_premium</span>
                                {t("premium_title")}
                            </p>
                            <p className="text-xs text-on-surface-variant mb-4 px-2">
                                {t("premium_desc")}
                            </p>
                            <Link href="/signup" className="btn-primary w-full h-[38px] flex items-center justify-center text-sm shadow-sm transition-colors">
                                {t("premium_cta")}
                            </Link>
                        </div>
                    ) : (
                        <>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && send()}
                                    placeholder={t("placeholder")}
                                    className="input flex-1 text-sm rounded-xl py-2 px-3 shadow-none focus:ring-1"
                                />
                                <button
                                    onClick={send}
                                    disabled={loading || !input.trim()}
                                    className="btn-primary w-10 h-10 p-0 flex items-center justify-center rounded-xl shrink-0 shadow-sm"
                                >
                                    <span className="material-symbols-outlined text-[18px]">send</span>
                                </button>
                            </div>
                            {/* Transparencia EU AI Act / MiFID II: el resto de la app ya
                                etiqueta el contenido IA (footer); el chat lo hace aquí. */}
                            <p className="mt-2 text-[10px] leading-snug text-on-surface-variant/70 text-center">
                                {t("disclaimer")}
                            </p>
                        </>
                    )}
                </div>
            </div>

            {/* Botón Trigger Disparador FAB */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`pointer-events-auto rounded-full h-14 w-14 shadow-lg flex items-center justify-center transition-all duration-300 ${isOpen ? "bg-surface-container text-ink-primary hover:bg-surface-container-high border border-divider" : "bg-ink-primary text-paper-base hover:scale-105"}`}
                aria-label={t("aria_toggle")}
                title={isOpen ? t("tooltip_close") : t("title")}
            >
                {isOpen ? (
                    <span className="material-symbols-outlined text-[24px]">keyboard_arrow_down</span>
                ) : (
                    <span className="material-symbols-outlined text-[26px]">auto_awesome</span>
                )}
            </button>

        </div>
    )
}
