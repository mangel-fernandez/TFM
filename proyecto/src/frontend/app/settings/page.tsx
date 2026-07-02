"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { useTheme, type Theme } from "@/lib/theme/ThemeProvider"
import type { User } from "@supabase/supabase-js"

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
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.replace("/login?next=/settings")
      } else {
        setUser(user)
        setLoading(false)
      }
    })
  }, [router])

  if (loading) return null

  return (
    <div className="max-w-2xl mx-auto px-gutter py-stack-lg">
      <div className="mb-stack-lg">
        <h1 className="font-headline-md text-headline-md text-ink-primary mb-1">Ajustes</h1>
        <p className="text-on-surface-variant">Personaliza tu experiencia en la plataforma.</p>
      </div>

      {/* Apariencia */}
      <section className="mb-stack-lg">
        <h2 className="label-caps mb-stack-sm">Apariencia</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {THEMES.map((t) => {
            const isActive = theme === t.id
            return (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                className={`text-left rounded-xl p-4 border-2 transition-all duration-200 bg-surface-container-lowest ${
                  isActive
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
                  <span className="text-sm font-medium text-ink-primary">{t.label}</span>
                  {isActive && (
                    <span className="material-symbols-outlined text-accent-terra text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                  )}
                </div>
                <p className="text-xs text-on-surface-variant">{t.description}</p>
              </button>
            )
          })}
        </div>
      </section>

      {/* Cuenta */}
      <section>
        <h2 className="label-caps mb-stack-sm">Cuenta</h2>
        <div className="bg-surface-container-lowest border border-divider rounded-xl p-4 flex flex-col gap-3">
          <div>
            <p className="label-caps mb-0.5">Email</p>
            <p className="font-data-sm text-data-sm text-ink-primary">{user?.email}</p>
          </div>
          <div className="border-t border-divider pt-3">
            <p className="label-caps mb-0.5">ID de usuario</p>
            <p className="font-data-sm text-data-sm text-on-surface-variant truncate">{user?.id}</p>
          </div>
        </div>
      </section>
    </div>
  )
}
