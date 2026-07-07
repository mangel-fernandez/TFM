"use client"

import { useEffect, useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { useLocale } from "next-intl"
import { api } from "@/lib/api"
import { setUserLocale } from "@/lib/locale"

type Lang = "es" | "en"

const LANGS: { id: Lang; label: string }[] = [
  { id: "es", label: "Español" },
  { id: "en", label: "English" },
]

function FlagIcon({ lang }: { lang: Lang }) {
  if (lang === "es") {
    return (
      <svg viewBox="0 0 24 16" className="h-4 w-6 shrink-0 rounded-[2px] border border-black/10" aria-hidden="true">
        <rect width="24" height="16" fill="#AA151B" />
        <rect y="4" width="24" height="8" fill="#F1BF00" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 16" className="h-4 w-6 shrink-0 rounded-[2px] border border-black/10" aria-hidden="true">
      <rect width="24" height="16" fill="#012169" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#fff" strokeWidth="3.2" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#C8102E" strokeWidth="1.4" />
      <path d="M12 0 V16 M0 8 H24" stroke="#fff" strokeWidth="5.2" />
      <path d="M12 0 V16 M0 8 H24" stroke="#C8102E" strokeWidth="3" />
    </svg>
  )
}

export default function LangSelector({ isAuthenticated }: { isAuthenticated: boolean }) {
  const locale = useLocale()
  const [lang, setLang] = useState<Lang>((locale as Lang) || "es")
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    if (!isAuthenticated) return
    api.userMe()
      .then((me) => {
        const l = me.preferences?.language
        if (l === "es" || l === "en") {
          setLang(l)
          if (l !== locale) {
            setUserLocale(l).then(() => router.refresh())
          }
        }
      })
      .catch(() => { })
  }, [isAuthenticated, locale, router])

  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [open])

  if (!isAuthenticated) return null

  async function handleSelect(id: Lang) {
    setLang(id)
    setOpen(false)
    await setUserLocale(id)
    router.refresh()
    await api.updatePreferences({ language: id })
  }

  return (
    <div className="relative" ref={ref}>
      <button
        aria-label="Seleccionar idioma"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 p-2 text-on-surface-variant hover:text-ink-primary transition-colors"
      >
        <FlagIcon lang={lang} />
        <span className="material-symbols-outlined text-[14px]">arrow_drop_down</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 w-36 bg-surface-container rounded-lg shadow-lg border border-divider overflow-hidden z-50">
          {LANGS.map((l) => (
            <button
              key={l.id}
              onClick={() => handleSelect(l.id)}
              className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 transition-colors ${lang === l.id
                ? "bg-surface-container-high text-ink-primary font-medium"
                : "text-on-surface-variant hover:bg-surface-container-high"
                }`}
            >
              <FlagIcon lang={l.id} />
              {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
