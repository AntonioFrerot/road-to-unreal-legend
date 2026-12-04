"use client"

import { useEffect, useState } from "react"
import { Shield, X } from "lucide-react"
import { useAccount } from "@/components/account-provider"
import { challenges } from "@/config/challenges"
import { ChallengeMini } from "@/components/challenge-cards"
import { JetonAmount } from "@/components/jeton-amount"
import { cardJetons } from "@/lib/text"
import { useDialogScrollLock } from "@/components/dialog-scroll-lock"

type Purchase = {
  id: string
  accountId: string
  pseudo: string
  title: string
  titles?: string[]
  cents: number
  hasAvatar: boolean
  players?: Array<"antonio" | "andrew">
}

export function PurchaseHistory({ initial }: { initial: Purchase[] }) {
  const { account, refresh, openAuth, openRecharge } = useAccount()
  const [purchases, setPurchases] = useState(initial)
  const [target, setTarget] = useState<Purchase | null>(null)
  const [error, setError] = useState("")
  const [defending, setDefending] = useState(false)
  useDialogScrollLock(Boolean(target && account))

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

  function askDefend(purchase: Purchase) {
    if (!account) {
      openAuth()
      return
    }
    setError("")
    setTarget(purchase)
  }

  async function confirmDefend() {
    if (!target || !account || account.id === target.accountId || account.balanceCents < target.cents) return
    setDefending(true)
    setError("")
    try {
      const response = await fetch("/api/purchases/defend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: target.id }),
      })
      const payload = (await response.json()) as { error?: string }
      if (!response.ok) {
        setError(payload.error || "La défense a échoué. Réessayez.")
        return
      }
      setTarget(null)
      await refresh()
      window.dispatchEvent(new Event("rtul-purchases"))
    } catch {
      setError("La défense a échoué. Réessayez.")
    } finally {
      setDefending(false)
    }
  }

  function eventTitles(purchase: Purchase) {
    return purchase.titles && purchase.titles.length > 1 ? purchase.titles : [purchase.title]
  }

  function eventLabel(purchase: Purchase) {
    const titles = eventTitles(purchase)
    if (titles.length === 1) return `« ${titles[0]} »`
    if (titles.length === 2) return `« ${titles[0]} » et « ${titles[1]} »`
    return `${titles.slice(0, -1).map((title) => `« ${title} »`).join(", ")} et « ${titles[titles.length - 1]} »`
  }

  const ownEvent = Boolean(target && account && account.id === target.accountId)
  const defendCost = (purchase: Purchase) => purchase.cents * 3
  const enough = Boolean(target && account && account.balanceCents >= defendCost(target))

  return (
    <section className="starea-history" aria-live="polite">
      <h2 className="font-display text-3xl tracking-[0.04em]">Événements à venir</h2>
      {purchases.length === 0 ? (
        <p className="mt-4 text-white/60">Aucun événement à venir.</p>
      ) : (
        <ol className="mt-4 divide-y divide-white/10">
          {purchases.map((purchase) => (
            <li key={purchase.id} className="event-row">
              <span className="event-main">
                <span className="event-head">
                  {purchase.hasAvatar ? (
                    <img src={`/api/avatars/${purchase.accountId}`} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-sm">
                      {purchase.pseudo.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="event-copy text-lg">{purchase.pseudo} a acheté :</span>
                </span>
                <span className="event-cards">
                  {eventTitles(purchase).map((title) => {
                    const challenge = challenges.find((item) => item.title === title)
                    const alone = eventTitles(purchase).length === 1
                    return <ChallengeMini key={title} title={title} cents={alone ? purchase.cents : cardJetons(challenge?.cents ?? purchase.cents)} />
                  })}
                </span>
              </span>
              <button type="button" className="event-defend" onClick={() => askDefend(purchase)}>
                <Shield aria-hidden="true" />
                <span>Défendre</span>
                <strong><JetonAmount count={defendCost(purchase)} /></strong>
              </button>
            </li>
          ))}
        </ol>
      )}
      {target && account ? (
        <div className="dialog-layer fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={() => setTarget(null)} />
          <div role="dialog" aria-modal="true" aria-labelledby="defense-title" className="glass-line relative w-full max-w-md rounded-[1.5rem] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs tracking-[0.22em] text-electric uppercase">
                  Solde <JetonAmount count={account.balanceCents} />
                </p>
                <h2 id="defense-title" className="font-display mt-2 text-4xl tracking-wide">
                  DÉFENDRE
                </h2>
              </div>
              <button type="button" className="btn btn-quiet min-h-10 px-3" onClick={() => setTarget(null)}>
                <X className="h-4 w-4" />
                <span className="sr-only">Fermer</span>
              </button>
            </div>
            <p className="mt-4 text-lg leading-7 text-white">
              Vous êtes sur le point de défendre {eventLabel(target)} pour <JetonAmount count={defendCost(target)} />. Cet événement sera annulé.
            </p>
            {ownEvent ? <p className="mt-3 text-sm text-white">Vous ne pouvez pas défendre votre propre événement.</p> : null}
            {!ownEvent && !enough ? (
              <p className="mt-3 text-sm text-white">
                Solde insuffisant.{" "}
                <button type="button" className="text-electric underline" onClick={openRecharge}>
                  Rechargez
                </button>
                .
              </p>
            ) : null}
            {error ? <p className="mt-3 text-sm text-white">{error}</p> : null}
            <button type="button" className="btn btn-primary mt-6 w-full" disabled={defending || ownEvent || !enough} onClick={() => void confirmDefend()}>
              {defending ? "Défense…" : "Défendre"}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
