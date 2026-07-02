"use client"

import React, { createContext, useCallback, useContext, useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"

export type Theme = "warm" | "dark" | "indigo"

const VALID_THEMES: Theme[] = ["warm", "dark", "indigo"]
const THEME_KEY = "app-theme"
const DEFAULT_THEME: Theme = "warm"

interface ThemeCtx {
  theme: Theme
  setTheme: (t: Theme) => Promise<void>
}

const ThemeContext = createContext<ThemeCtx>({
  theme: DEFAULT_THEME,
  setTheme: async () => {},
})

export function useTheme() {
  return useContext(ThemeContext)
}

function applyTheme(t: Theme) {
  const root = document.documentElement
  if (t === "warm") {
    root.removeAttribute("data-theme")
  } else {
    root.setAttribute("data-theme", t)
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(DEFAULT_THEME)

  useEffect(() => {
    // 1. Aplicar tema desde localStorage inmediatamente (evita flash)
    try {
      const local = localStorage.getItem(THEME_KEY) as Theme | null
      if (local && VALID_THEMES.includes(local)) {
        applyTheme(local)
        setThemeState(local)
      }
    } catch { /* noop */ }

    // 2. Sincronizar con Supabase user_metadata (tiene precedencia)
    supabase.auth.getSession().then(({ data: { session } }) => {
      const meta = session?.user?.user_metadata?.theme as Theme | undefined
      if (meta && VALID_THEMES.includes(meta)) {
        applyTheme(meta)
        setThemeState(meta)
        try { localStorage.setItem(THEME_KEY, meta) } catch { /* noop */ }
      }
    })
  }, [])

  const setTheme = useCallback(async (t: Theme) => {
    applyTheme(t)
    setThemeState(t)
    try { localStorage.setItem(THEME_KEY, t) } catch { /* noop */ }

    const { data: { session } } = await supabase.auth.getSession()
    if (session) {
      await supabase.auth.updateUser({ data: { theme: t } })
    }
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
