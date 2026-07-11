"use client"

import { useEffect, useState, useRef } from "react"
import { useCurrency } from "@/components/providers/CurrencyProvider"

const CURRENCIES = ["USD", "EUR", "GBP"]

export default function CurrencySelector({ isAuthenticated }: { isAuthenticated: boolean }) {
    const { currencyCode, setCurrency } = useCurrency()
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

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

    function handleSelect(c: string) {
        setOpen(false)
        setCurrency(c)
    }

    return (
        <div className="relative" ref={ref}>
            <button
                aria-label="Seleccionar divisa"
                onClick={() => setOpen(!open)}
                className="flex items-center gap-1 p-2 text-on-surface-variant hover:text-ink-primary transition-colors font-medium text-sm"
            >
                <span className="font-bold text-[16px] leading-none mb-[1px]">
                    {currencyCode === "USD" ? "$" : currencyCode === "EUR" ? "€" : "£"}
                </span>
                <span>{currencyCode}</span>
                <span className="material-symbols-outlined text-[14px]">arrow_drop_down</span>
            </button>

            {open && (
                <div className="absolute right-0 top-full mt-1 w-24 bg-surface-container rounded-lg shadow-lg border border-divider overflow-hidden z-50">
                    {CURRENCIES.map((c) => (
                        <button
                            key={c}
                            onClick={() => handleSelect(c)}
                            className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 transition-colors ${currencyCode === c
                                ? "bg-surface-container-high text-ink-primary font-medium"
                                : "text-on-surface-variant hover:bg-surface-container-high"
                                }`}
                        >
                            <span className="font-bold text-[16px] leading-none w-4 text-center">
                                {c === "USD" ? "$" : c === "EUR" ? "€" : "£"}
                            </span>
                            {c}
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}
