"use client"

import { useEffect, useState, type ReactNode } from "react"
import { Shield, X } from "lucide-react"
import { useAccount } from "@/components/account-provider"
import { challengeChoosesPlayer, challenges } from "@/config/challenges"
import { ChallengeMini } from "@/components/challenge-cards"
import { JetonAmount } from "@/components/jeton-amount"
import { cardJetons } from "@/lib/text"
import { useDialogScrollLock } from "@/components/dialog-scroll-lock"

type PlayerId = "antonio" | "andrew"

type Purchase = {
  id: string
  accountId: string
  pseudo: string
  title: string
  titles?: string[]
  cents: number
  hasAvatar: boolean
  players?: PlayerId[]
  cardPlayers?: Array<{ title: string; players: PlayerId[] }>
}

type EventBoards = {
  current: Purchase | null
  upcoming: Purchase[]
  past: Purchase[]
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

function playersForCard(purchase: Purchase, title: string): PlayerId[] | undefined {
  if (!challengeChoosesPlayer(title)) return undefined
  const fromCard = purchase.cardPlayers?.find((item) => item.title === title)?.players
  if (fromCard && fromCard.length > 0) return fromCard
  if (eventTitles(purchase).length === 1 && purchase.players && purchase.players.length > 0) return purchase.players
  return undefined
}

function EventCards({ purchase }: { purchase: Purchase }) {
  const titles = eventTitles(purchase)
  return (
    <span className="event-cards">
      {titles.map((title) => {
        const challenge = challenges.find((item) => item.title === title)
        const alone = titles.length === 1
        return (
          <ChallengeMini
            key={title}
            title={title}
            cents={alone ? purchase.cents : cardJetons(challenge?.cents ?? purchase.cents)}
            players={playersForCard(purchase, title)}
          />
        )
      })}
    </span>
  )
}

function EventIdentity({ purchase }: { purchase: Purchase }) {
  return (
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
  )
}

function EventBlock({
  title,
  empty,
  items,
}: {
  title: string
  empty: string
  items: ReactNode[]
}) {
  return (
    <section className="starea-history" aria-live="polite">
      <h2 className="font-display text-3xl tracking-[0.04em]">{title}</h2>
      {items.length > 0 ? <ol className="mt-4 divide-y divide-white/10">{items}</ol> : <p className="mt-4 text-white/60">{empty}</p>}
    </section>
  )
}

export function PurchaseHistory({ initial }: { initial: EventBoards }) {
  const { account, refresh, openAuth, openRecharge } = useAccount()
  const [boards, setBoards] = useState(initial)
  const [target, setTarget] = useState<Purchase | null>(null)
  const [finishTarget, setFinishTarget] = useState<Purchase | null>(null)
  const [error, setError] = useState("")
  const [finishError, setFinishError] = useState("")
  const [defending, setDefending] = useState(false)
  const [finishing, setFinishing] = useState(false)
  useDialogScrollLock(Boolean((target && account) || (finishTarget && account?.admin)))

  useEffect(() => {
    let stopped = false
    const load = async () => {
      try {
        const response = await fetch("/api/purchases", { cache: "no-store" })
        if (!response.ok) return
        const payload = (await response.json()) as Partial<EventBoards>
        if (
          stopped ||
          (payload.current !== null && payload.current !== undefined && typeof payload.current !== "object") ||
          (payload.upcoming !== undefined && !Array.isArray(payload.upcoming)) ||
          (payload.past !== undefined && !Array.isArray(payload.past))
        ) {
          return
        }
        if (payload.current !== undefined || payload.upcoming || payload.past) {
          setBoards({
            current: payload.current ?? null,
            upcoming: payload.upcoming ?? [],
            past: payload.past ?? [],
          })
        }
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

  function askFinish(purchase: Purchase) {
    if (!account?.admin) return
    setFinishError("")
    setFinishTarget(purchase)
  }

  async function confirmDefend() {
    if (!target || !account || account.id === target.accountId || account.balanceCents < defendCost(target)) return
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

  async function confirmFinish() {
    if (!finishTarget || !account?.admin) return
    setFinishing(true)
    setFinishError("")
    try {
      const response = await fetch("/api/purchases/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: finishTarget.id }),
      })
      const payload = (await response.json()) as { error?: string }
      if (!response.ok) {
        setFinishError(payload.error || "La clôture a échoué. Réessayez.")
        return
      }
      setFinishTarget(null)
      window.dispatchEvent(new Event("rtul-purchases"))
    } catch {
      setFinishError("La clôture a échoué. Réessayez.")
    } finally {
      setFinishing(false)
    }
  }

  const ownEvent = Boolean(target && account && account.id === target.accountId)
  const defendCost = (purchase: Purchase) => purchase.cents * 3
  const enough = Boolean(target && account && account.balanceCents >= defendCost(target))

  return (
    <div className="event-boards">
      <EventBlock
        title="Événement en cours"
        empty="Aucun événement en cours."
        items={
          boards.current
            ? [
                <li key={boards.current.id} className={account?.admin ? "event-row" : "event-row event-row-solo"}>
                  <span className="event-main">
                    <EventIdentity purchase={boards.current} />
                    <EventCards purchase={boards.current} />
                  </span>
                  {account?.admin ? (
                    <button type="button" className="btn btn-primary event-finish-btn" onClick={() => askFinish(boards.current!)}>
                      Terminer
                    </button>
                  ) : null}
                </li>,
              ]
            : []
        }
      />

      <EventBlock
        title="Événements à venir"
        empty="Aucun événement à venir."
        items={boards.upcoming.map((purchase) => (
          <li key={purchase.id} className="event-row">
            <span className="event-main">
              <EventIdentity purchase={purchase} />
              <EventCards purchase={purchase} />
            </span>
            <button type="button" className="event-defend" onClick={() => askDefend(purchase)}>
              <Shield aria-hidden="true" />
              <span>Défendre</span>
              <strong>
                <JetonAmount count={defendCost(purchase)} />
              </strong>
            </button>
          </li>
        ))}
      />

      <EventBlock
        title="Événements passés"
        empty="Aucun événement passé."
        items={boards.past.map((purchase) => (
          <li key={purchase.id} className="event-row event-row-solo">
            <span className="event-main">
              <EventIdentity purchase={purchase} />
              <EventCards purchase={purchase} />
            </span>
          </li>
        ))}
      />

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

      {finishTarget && account?.admin ? (
        <div className="dialog-layer fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={() => setFinishTarget(null)} />
          <div role="dialog" aria-modal="true" aria-labelledby="finish-title" className="glass-line relative w-full max-w-md rounded-[1.5rem] p-6">
            <div className="flex items-start justify-between gap-4">
              <h2 id="finish-title" className="font-display text-4xl tracking-wide">
                TERMINER
              </h2>
              <button type="button" className="btn btn-quiet min-h-10 px-3" onClick={() => setFinishTarget(null)}>
                <X className="h-4 w-4" />
                <span className="sr-only">Fermer</span>
              </button>
            </div>
            <p className="mt-4 text-lg leading-7 text-white">
              Déplacer {eventLabel(finishTarget)} vers les événements passés ?
            </p>
            {finishError ? <p className="mt-3 text-sm text-white">{finishError}</p> : null}
            <button type="button" className="btn btn-primary mt-6 w-full" disabled={finishing} onClick={() => void confirmFinish()}>
              {finishing ? "Clôture…" : "Terminer"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
