"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { api, type PortfolioOut } from "@/lib/api"
import { useAuth } from "@/lib/auth"

export default function PortfolioCards() {
  const { user } = useAuth()
  const [portfolios, setPortfolios] = useState<PortfolioOut[]>([])

  useEffect(() => {
    if (!user) return
    api.listPortfolios()
      .then((data) => setPortfolios(data.filter((p) => p.asset_count > 0).slice(0, 3)))
      .catch(() => {})
  }, [user])

  if (!user || portfolios.length === 0) return null

  return (
    <section>
      <h2 className="font-headline-md text-headline-md text-ink-primary mb-4">Mis carteras</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {portfolios.map((p) => (
          <Link key={p.id} href={`/portfolio?id=${p.id}`}>
            <div className="card group p-5 hover:ring-1 hover:ring-accent-terra/30 transition-all">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-headline-md text-ink-primary" style={{ fontSize: "16px" }}>{p.name}</h3>
                {p.is_default && (
                  <span className="label-caps text-accent-terra">Principal</span>
                )}
              </div>
              <div className="flex items-center gap-4 text-sm text-on-surface-variant">
                <span>{p.asset_count} activos</span>
                <span>{p.currency}</span>
                {p.benchmark && <span>vs {p.benchmark}</span>}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
