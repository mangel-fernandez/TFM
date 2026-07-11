"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { setUserLocale } from "@/lib/locale"
import { supabase } from "@/lib/supabase"
import { api, type ChatModelInfo } from "@/lib/api"
import { useTheme, type Theme } from "@/lib/theme/ThemeProvider"
import { useCurrency } from "@/components/providers/CurrencyProvider"
import type { User } from "@supabase/supabase-js"

type Lang = "es" | "en"

const LANGUAGES: { id: Lang; label: string }[] = [
  { id: "es", label: "Español" },
  { id: "en", label: "English" },
]

// Banderas como SVG inline: los emojis de bandera (🇪🇸/🇬🇧) no se renderizan
// en Windows — el navegador muestra las letras "ES"/"GB" en su lugar.
function FlagIcon({ lang }: { lang: Lang }) {
  if (lang === "es") {
    return (
      <svg viewBox="0 0 24 16" className="h-4 w-6 shrink-0 rounded-[3px] border border-black/10" aria-hidden="true">
        <rect width="24" height="16" fill="#AA151B" />
        <rect y="4" width="24" height="8" fill="#F1BF00" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 16" className="h-4 w-6 shrink-0 rounded-[3px] border border-black/10" aria-hidden="true">
      <rect width="24" height="16" fill="#012169" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#fff" strokeWidth="3.2" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#C8102E" strokeWidth="1.4" />
      <path d="M12 0 V16 M0 8 H24" stroke="#fff" strokeWidth="5.2" />
      <path d="M12 0 V16 M0 8 H24" stroke="#C8102E" strokeWidth="3" />
    </svg>
  )
}

const THEMES: {
  id: Theme
  label: string
  description: string
  surface: string
  accent: string
  text: string
  dark: boolean
}[] = [
    {
      id: "warm",
      label: "Cálido",
      description: "Tonos crema y tierra. Interfaz clásica.",
      surface: "#fcf9ef",
      accent: "#D97757",
      text: "#141413",
      dark: false,
    },
    {
      id: "dark",
      label: "Oscuro",
      description: "Terminal oscuro. Ideal para sesiones largas.",
      surface: "#0f0f0d",
      accent: "#D97757",
      text: "#f0ede4",
      dark: true,
    },
    {
      id: "indigo",
      label: "Índigo",
      description: "Azul institucional. Tono financiero clásico.",
      surface: "#f8f9ff",
      accent: "#4338ca",
      text: "#0b1c30",
      dark: false,
    },
  ]

export default function SettingsPage() {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const { currencyCode, setCurrency } = useCurrency()
  const s = useTranslations("settings")
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const locale = useLocale()
  const [language, setLanguageState] = useState<Lang>((locale as Lang) || "es")
  const [savingLang, setSavingLang] = useState(false)
  // F-019: selección de modelo del asistente IA
  const [models, setModels] = useState<ChatModelInfo[]>([])
  const [defaultModel, setDefaultModel] = useState<string>("")
  const [selectedModel, setSelectedModel] = useState<string>("")
  const [modelsError, setModelsError] = useState(false)
  const [savingModel, setSavingModel] = useState(false)
  const [modelSaved, setModelSaved] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.replace("/login?next=/settings")
        return
      }
      setUser(user)
      setLoading(false)
    })
  }, [router])

  useEffect(() => {
    if (!user) return
    api.userMe().then((me) => {
      // F-019: Leemos la prefrencia de IA
      const pref = me.preferences?.llm_model
      if (pref) setSelectedModel(pref)
    }).catch(() => { /* silencioso */ })
  }, [user])

  useEffect(() => {
    if (!user) return
    api.chatModels().then((res) => {
      setModels(res.models)
      setDefaultModel(res.default)
      // Sin preferencia guardada → se marca el default del servidor.
      setSelectedModel((prev) => prev || res.default)
    }).catch(() => setModelsError(true))
  }, [user])

  async function handleModel(id: string) {
    setSelectedModel(id)
    setSavingModel(true)
    setModelSaved(false)
    try {
      // Elegir el default equivale a no tener preferencia (null).
      await api.updatePreferences({ llm_model: id === defaultModel ? null : id })
      setModelSaved(true)
    } catch { /* silencioso */ } finally {
      setSavingModel(false)
    }
  }

  async function handleLanguage(lang: Lang) {
    setLanguageState(lang)
    setSavingLang(true)
    try {
      await setUserLocale(lang)
      router.refresh()
      await api.updatePreferences({ language: lang })
    } catch { /* silencioso */ } finally {
      setSavingLang(false)
    }
  }

  if (loading) return null

  return (
    <div className="max-w-2xl mx-auto px-gutter py-stack-lg">
      <div className="mb-stack-lg">
        <h1 className="font-headline-md text-headline-md text-ink-primary mb-1">{s("title")}</h1>
        <p className="text-on-surface-variant">{s("description")}</p>
      </div>

      {/* Apariencia */}
      <section className="mb-stack-lg">
        <h2 className="label-caps mb-stack-sm">{s("appearance")}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {THEMES.map((t) => {
            const isActive = theme === t.id
            const label = t.id === "warm" ? s("theme_warm_label") : t.id === "dark" ? s("theme_dark_label") : s("theme_indigo_label")
            const description = t.id === "warm" ? s("theme_warm_desc") : t.id === "dark" ? s("theme_dark_desc") : s("theme_indigo_desc")
            return (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                className={`text-left rounded-xl p-4 border-2 transition-all duration-200 bg-surface-container-lowest ${isActive
                  ? "border-accent-terra shadow-sm"
                  : "border-divider hover:border-outline-variant"
                  }`}
              >
                {/* Mini preview del tema */}
                <div
                  className="w-full h-16 rounded-lg mb-3 relative overflow-hidden"
                  style={{ background: t.surface, border: "1px solid rgba(0,0,0,0.08)" }}
                >
                  {/* Accent bottom bar */}
                  <div className="absolute bottom-0 left-0 right-0 h-1" style={{ background: t.accent }} />
                  {/* Fake nav line */}
                  <div
                    className="absolute left-0 top-0 bottom-0 w-8"
                    style={{ background: t.dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)" }}
                  />
                  {/* Fake content lines */}
                  <div className="absolute top-3 left-10 flex flex-col gap-1.5">
                    <div className="w-14 h-1.5 rounded-sm" style={{ background: t.text, opacity: 0.2 }} />
                    <div className="w-10 h-1.5 rounded-sm" style={{ background: t.text, opacity: 0.12 }} />
                  </div>
                  {/* Fake card */}
                  <div
                    className="absolute bottom-3 right-2 w-10 h-5 rounded"
                    style={{ background: t.dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)" }}
                  />
                </div>

                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-sm font-medium text-ink-primary">{label}</span>
                  {isActive && (
                    <span className="material-symbols-outlined text-accent-terra text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                  )}
                </div>
                <p className="text-xs text-on-surface-variant">{description}</p>
              </button>
            )
          })}
        </div>
      </section>

      {/* Preferencias Regionales (Idioma y Divisa) */}
      <section className="mb-stack-lg">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

          {/* Columna Idioma */}
          <div>
            <h2 className="label-caps mb-stack-sm">{s("language_title")}</h2>
            <div className="flex gap-3">
              {LANGUAGES.map((l) => {
                const isActive = language === l.id
                return (
                  <button
                    key={l.id}
                    onClick={() => handleLanguage(l.id)}
                    disabled={savingLang}
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 transition-all duration-200 text-sm font-medium ${isActive
                      ? "border-accent-terra bg-surface-container text-ink-primary shadow-sm"
                      : "border-divider bg-surface-container-lowest text-on-surface-variant hover:border-outline-variant"
                      }`}
                  >
                    <FlagIcon lang={l.id} />
                    {l.label}
                    {isActive && (
                      <span className="material-symbols-outlined text-accent-terra text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                        check_circle
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
            <p className="text-xs text-on-surface-variant mt-2 opacity-70">{s("language_info")}</p>
          </div>

          {/* Columna Divisa */}
          <div>
            <h2 className="label-caps mb-stack-sm">
              {s("currency_title")}
            </h2>
            <p className="text-sm text-on-surface-variant mb-4">
              {s("currency_info")}
            </p>

            <div role="radiogroup" aria-label={s("currency_title")} className="flex flex-col gap-3">
              {[
                { code: "EUR", label: s("currency_eur"), hint: s("currency_eur_hint") },
                { code: "GBP", label: s("currency_gbp"), hint: "" },
                { code: "USD", label: s("currency_usd"), hint: "" }
              ].map((c) => {
                const isActive = currencyCode === c.code
                return (
                  <label
                    key={c.code}
                    className="flex items-center gap-3 cursor-pointer text-sm font-medium text-ink-primary group"
                  >
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${isActive ? 'border-sky-600' : 'border-outline group-hover:border-outline-variant'}`}>
                      {isActive && <div className="w-2.5 h-2.5 rounded-full bg-sky-600" />}
                    </div>
                    <input
                      type="radio"
                      name="currency_selection"
                      value={c.code}
                      checked={isActive}
                      onChange={() => setCurrency(c.code)}
                      className="sr-only"
                    />
                    <span>
                      {c.label} {c.hint && <span className="text-on-surface-variant font-normal">{c.hint}</span>}
                    </span>
                  </label>
                )
              })}
            </div>
          </div>

        </div>
      </section>

      {/* Modelo del asistente IA (F-019) */}
      <section className="mb-stack-lg">
        <h2 className="label-caps mb-stack-sm">{s("ai_model_title")}</h2>
        {modelsError ? (
          <p role="alert" className="text-sm text-on-surface-variant bg-surface-container-lowest border border-divider rounded-xl p-4">
            {s("ai_model_error")}
          </p>
        ) : (
          <div role="radiogroup" aria-label="Modelo del asistente IA" className="flex flex-col gap-2">
            {models.map((m) => {
              const isActive = selectedModel === m.id
              return (
                <button
                  key={m.id}
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => handleModel(m.id)}
                  disabled={savingModel}
                  className={`text-left rounded-xl px-4 py-3 border-2 transition-all duration-200 bg-surface-container-lowest ${isActive
                    ? "border-accent-terra shadow-sm"
                    : "border-divider hover:border-outline-variant"
                    }`}
                >
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-sm font-medium text-ink-primary">
                      {m.label}
                      {m.id === defaultModel && (
                        <span className="ml-2 text-xs text-on-surface-variant">{s("ai_model_default")}</span>
                      )}
                    </span>
                    {isActive && (
                      <span className="material-symbols-outlined text-accent-terra text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                        check_circle
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-on-surface-variant">{m.description}</p>
                </button>
              )
            })}
          </div>
        )}
        <p className="text-xs text-on-surface-variant mt-2 opacity-70">
          {s("ai_model_speed")}
          {modelSaved && <span className="ml-2 text-accent-terra">{s("ai_model_saved")}</span>}
        </p>
      </section>

      {/* Cuenta */}
      <section>
        <h2 className="label-caps mb-stack-sm">{s("account_title")}</h2>
        <div className="bg-surface-container-lowest border border-divider rounded-xl p-4 flex flex-col gap-3">
          <div>
            <p className="label-caps mb-0.5">{s("account_email")}</p>
            <p className="font-data-sm text-data-sm text-ink-primary">{user?.email}</p>
          </div>
          <div className="border-t border-divider pt-3">
            <p className="label-caps mb-0.5">{s("account_user_id")}</p>
            <p className="font-data-sm text-data-sm text-on-surface-variant truncate">{user?.id}</p>
          </div>
        </div>
      </section>
    </div>
  )
}
