import type { Metadata } from "next"
import Providers from "@/components/Providers"
import LayoutShell from "@/components/LayoutShell"
import { NextIntlClientProvider } from "next-intl"
import { getMessages, getLocale } from "next-intl/server"
import "./globals.css"

export const metadata: Metadata = {
  title: "AI Portfolio Analyzer",
  description: "Análisis financiero multi-activo con asistencia de IA",
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  const messages = await getMessages()

  return (
    <html lang={locale}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
        {/* EU AI Act Transparency Meta Tags */}
        <meta name="ai-generated" content="partial" />
        <meta name="ai-transparency" content="Compliant with EU AI Act Art.50" />
      </head>
      <body className="min-h-screen">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers>
            <LayoutShell>{children}</LayoutShell>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
