"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react"
import { useAuth } from "@/lib/auth"
import { API_BASE, api } from "@/lib/api"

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

        // Locale fijo ("en-US": coma de millares, punto decimal) en vez de
        // `undefined` (locale del SO/navegador) — con `undefined`, dos
        // usuarios con la misma divisa elegida veían "4,000.00" o "4.000,00"
        // según el locale de su sistema operativo, sin relación con el
        // idioma/divisa que configuran en la app (bug real, no solo de test;
        // detectado 2026-07-16 al correr la suite en Linux por primera vez).
        // Si la moneda es Euro, la convención suele poner el símbolo al final (ej: 12.00 €)
        // Para USD y GBP va delante (ej: $12.00)
        if (currencyCode === "EUR") {
            return `${val.toLocaleString("en-US", { minimumFractionDigits: fractions, maximumFractionDigits: fractions })} ${sym}`
        }
        return `${sym}${val.toLocaleString("en-US", { minimumFractionDigits: fractions, maximumFractionDigits: fractions })}`
    }, [convertValue, currencyCode])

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
