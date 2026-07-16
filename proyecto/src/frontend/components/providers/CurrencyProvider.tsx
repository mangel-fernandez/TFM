"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react"
import { useAuth } from "@/lib/auth"
import { API_BASE, api } from "@/lib/api"
import { useNumberLocale } from "@/lib/number-locale"

interface CurrencyContextType {
    currencyCode: string // e.g. "USD" | "EUR"
    currencySymbol: string // e.g. "$" | "€"
    setCurrency: (c: string) => void
    convertValue: (amountInUSD: number) => number
    formatCurrency: (amountInUSD: number, fractions?: number) => string
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined)

const SYMBOLS: Record<string, string> = {
    USD: "$",
    EUR: "€",
    GBP: "£"
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
    const { user, session } = useAuth()
    const numberLocale = useNumberLocale()
    const [currencyCode, setCurrencyState] = useState<string>("USD")
    const [fxRate, setFxRate] = useState<number>(1.0)

    // 1. Load initial preference
    useEffect(() => {
        async function loadPref() {
            // If user is authenticated, user profile might have the preferred currency.
            // Easiest is to fetch /user/me
            if (!user || !session) {
                const local = localStorage.getItem("ai_portfolio_currency")
                if (local) setCurrencyState(local)
                return
            }
            try {
                const res = await fetch(`${API_BASE}/user/me`, {
                    headers: { Authorization: `Bearer ${session.access_token}` }
                })
                if (res.ok) {
                    const data = await res.json()
                    if (data.profile?.currency) {
                        setCurrencyState(data.profile.currency)
                    }
                }
            } catch {
                // Ignored fallback
            }
        }
        loadPref()
    }, [user, session])

    // 2. Refresh FX rate when currencyCode changes
    useEffect(() => {
        async function fetchRate() {
            if (currencyCode === "USD") {
                setFxRate(1.0)
                return
            }
            try {
                const res = await fetch(`${API_BASE}/market/fx?base=USD&target=${currencyCode}`)
                if (res.ok) {
                    const data = await res.json()
                    setFxRate(data.rate || 1.0)
                }
            } catch {
                // Fallback to 1.0 on error
                setFxRate(1.0)
            }
        }
        fetchRate()
    }, [currencyCode])

    // 3. Update database when user actively sets currency
    const setCurrency = useCallback(async (newCurrency: string) => {
        setCurrencyState(newCurrency)
        localStorage.setItem("ai_portfolio_currency", newCurrency)

        if (user && session) {
            // Background save to Supabase via FastAPI user_profiles logic
            api.updateProfile({ currency: newCurrency }).catch(() => { })
        }
    }, [user, session])

    const convertValue = useCallback((amountInUSD: number) => {
        return amountInUSD * fxRate
    }, [fxRate])

    const formatCurrency = useCallback((amountInUSD: number, fractions: number = 2) => {
        const val = convertValue(amountInUSD)
        const sym = SYMBOLS[currencyCode] || currencyCode

        // Locale atado al idioma de la app (useNumberLocale, sobre next-intl),
        // no al del SO/navegador — ver lib/number-locale.ts.
        // Si la moneda es Euro, la convención suele poner el símbolo al final (ej: 12.00 €)
        // Para USD y GBP va delante (ej: $12.00)
        if (currencyCode === "EUR") {
            return `${val.toLocaleString(numberLocale, { minimumFractionDigits: fractions, maximumFractionDigits: fractions, useGrouping: "always" as any })} ${sym}`
        }
        return `${sym}${val.toLocaleString(numberLocale, { minimumFractionDigits: fractions, maximumFractionDigits: fractions, useGrouping: "always" as any })}`
    }, [convertValue, currencyCode, numberLocale])

    return (
        <CurrencyContext.Provider value={{ currencyCode, currencySymbol: SYMBOLS[currencyCode] || currencyCode, setCurrency, convertValue, formatCurrency }}>
            {children}
        </CurrencyContext.Provider>
    )
}

export function useCurrency() {
    const context = useContext(CurrencyContext)
    if (context === undefined) {
        throw new Error("useCurrency must be used within a CurrencyProvider")
    }
    return context
}
