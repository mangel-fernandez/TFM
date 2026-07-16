"use client"
import { useState } from "react"

interface AssetLogoProps {
    ticker: string
    size?: number
    className?: string
}

export default function AssetLogo({ ticker, size = 48, className = "" }: AssetLogoProps) {
    const [error, setError] = useState(false)
    // Remove crypto suffixes for Yahoo Finance tickers e.g. BTC-USD -> BTC 
    const cleanTicker = ticker.split('-')[0].toUpperCase()

    // companiesmarketcap CDN is a reliable, free, public host for 64px logos without API limits
    const url = `https://companiesmarketcap.com/img/company-logos/64/${cleanTicker}.webp`

    if (error) {
        return (
            <div
                className={`rounded-xl bg-surface-container-high border border-outline-variant/30 flex items-center justify-center flex-shrink-0 ${className}`}
                style={{ width: size, height: size }}
            >
                <span className="font-headline-md text-ink-primary font-bold" style={{ fontSize: size * 0.45 }}>
                    {ticker.charAt(0).toUpperCase()}
                </span>
            </div>
        )
    }

    return (
        <div
            // bg-white deliberado (no token): los logos del CDN están diseñados
            // sobre fondo claro (muchos con blanco incorporado) — un chip blanco
            // uniforme evita "cuadros" blancos dentro de chips oscuros en dark.
            className={`rounded-xl bg-white border border-outline-variant/20 flex items-center justify-center flex-shrink-0 overflow-hidden relative shadow-sm ${className}`}
            style={{ width: size, height: size }}
        >
            {/* 
        Using standard HTML <img> instead of next/image to avoid next.config.js domain whitelist exceptions
        and to guarantee fast direct hotlinking fallback handling.
      */}
            <img
                src={url}
                alt={`${ticker} logo`}
                style={{ width: size * 0.65, height: size * 0.65 }}
                className="object-contain"
                onError={() => setError(true)}
            />
        </div>
    )
}
