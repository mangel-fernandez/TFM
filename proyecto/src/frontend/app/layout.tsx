import type { Metadata } from "next"
import Sidebar from "@/components/Sidebar"
import Topbar from "@/components/Topbar"
import Providers from "@/components/Providers"
import "./globals.css"

export const metadata: Metadata = {
  title: "AI Portfolio Analyzer",
  description: "Análisis financiero multi-activo con asistencia de IA",
}

const DISCLAIMER = "La información proporcionada tiene carácter exclusivamente informativo y educativo. No constituye asesoramiento financiero."

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen">
        <Providers>
          <div className="flex">
            <Sidebar />

            <div className="ml-64 flex min-h-screen w-full flex-col">
              <Topbar />

              <main className="flex-1 pt-24 pb-32 px-gutter">
                <div className="mx-auto" style={{ maxWidth: "1440px" }}>
                  {children}
                </div>
              </main>

              <Footer />
            </div>
          </div>
        </Providers>
      </body>
    </html>
  )
}

function Footer() {
  return (
    <footer className="fixed bottom-0 right-0 z-20 border-t border-divider bg-surface-container-low px-gutter py-3"
      style={{ width: "calc(100% - 16rem)" }}>
      <div className="flex items-center justify-between">
        <p className="label-caps" style={{ opacity: 0.5 }}>
          {DISCLAIMER}
        </p>
        <div className="flex gap-4">
          <a href="/privacy" className="label-caps hover:text-accent-terra transition-colors" style={{ opacity: 0.5 }}>
            Privacidad
          </a>
          <a href="#" className="label-caps hover:text-accent-terra transition-colors" style={{ opacity: 0.5 }}>
            Términos
          </a>
        </div>
      </div>
    </footer>
  )
}
