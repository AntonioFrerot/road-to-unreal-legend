"use client"

import { useEffect, useState } from "react"
import { challengeForAmount } from "@/config/challenges"
import { formatEuro } from "@/lib/text"

type StareaDonation = {
  id: string
  name: string
  amountCents: number
  message: string | null
  createdAt: string
}

export function StareaHistory({ initial }: { initial: StareaDonation[] }) {
  const [donations, setDonations] = useState(initial)

  useEffect(() => {
    let stopped = false
    const load = async () => {
      try {
        const response = await fetch("/api/starea", { cache: "no-store" })
        if (!response.ok) return
        const payload = (await response.json()) as { donations?: StareaDonation[] }
        if (!stopped && Array.isArray(payload.donations)) setDonations(payload.donations)
      } catch {
        // Le prochain passage réessaiera.
      }
    }
    const timer = window.setInterval(load, 12_000)
    return () => {
      stopped = true
      window.clearInterval(timer)
    }
  }, [])

  return (
    <section className="starea-history" aria-live="polite">
      <h2 className="font-display text-3xl tracking-[0.04em]">Historique des dons</h2>
      {donations.length === 0 ? (
        <p className="mt-4 text-white/60">Aucun don pour le moment.</p>
      ) : (
        <ol className="mt-4 divide-y divide-white/10">
          {donations.map((donation) => {
            const challenge = challengeForAmount(donation.amountCents)
            return (
              <li key={donation.id} className="flex items-baseline justify-between gap-4 py-4">
                <span className="min-w-0">
                  <span className="block truncate text-lg">{donation.name}</span>
                  {challenge ? <span className="mt-1 block text-sm text-white/70">{challenge.title}</span> : null}
                  {donation.message ? <span className="mt-1 block text-sm text-white/55">{donation.message}</span> : null}
                </span>
                <span className="font-display shrink-0 text-2xl text-electric">{formatEuro(donation.amountCents)}</span>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
