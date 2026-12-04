"use client"

import { useEffect, useState } from "react"
import { formatEuro } from "@/lib/text"

type Purchase = {
  id: string
  accountId: string
  pseudo: string
  title: string
  cents: number
  hasAvatar: boolean
}

export function PurchaseHistory({ initial }: { initial: Purchase[] }) {
  const [purchases, setPurchases] = useState(initial)

  useEffect(() => {
    let stopped = false
    const load = async () => {
      try {
        const response = await fetch("/api/purchases", { cache: "no-store" })
        if (!response.ok) return
        const payload = (await response.json()) as { purchases?: Purchase[] }
        if (!stopped && Array.isArray(payload.purchases)) setPurchases(payload.purchases)
      } catch {
        // Le prochain passage réessaiera.
      }
    }
    void load()
    const timer = window.setInterval(load, 12_000)
    const onPurchase = () => void load()
    window.addEventListener("rtul-purchases", onPurchase)
    return () => {
      stopped = true
      window.clearInterval(timer)
      window.removeEventListener("rtul-purchases", onPurchase)
    }
  }, [])

  return (
    <section className="starea-history" aria-live="polite">
      <h2 className="font-display text-3xl tracking-[0.04em]">Historique</h2>
      {purchases.length === 0 ? (
        <p className="mt-4 text-white/60">Aucune carte achetée pour le moment.</p>
      ) : (
        <ol className="mt-4 divide-y divide-white/10">
          {purchases.map((purchase) => (
            <li key={purchase.id} className="flex items-center justify-between gap-4 py-4">
              <span className="flex min-w-0 items-center gap-3">
                {purchase.hasAvatar ? (
                  <img
                    src={`/api/avatars/${purchase.accountId}`}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-sm">
                    {purchase.pseudo.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate text-lg">{purchase.pseudo} a acheté {purchase.title}</span>
                </span>
              </span>
              <span className="font-display shrink-0 text-2xl text-electric">{formatEuro(purchase.cents)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
