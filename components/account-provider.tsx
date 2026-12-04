"use client"

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { Check, Plus, Trash2, X } from "lucide-react"
import { AccountDialog } from "@/components/account-dialog"
import { ChallengeSelect } from "@/components/challenge-cards"
import { challengeChoosesPlayer, challengeStandsAlone, challenges, purchaseJetons } from "@/config/challenges"
import { JetonAmount } from "@/components/jeton-amount"
import { useDialogScrollLock } from "@/components/dialog-scroll-lock"
import type { PublicAccount } from "@/lib/public-account"

type ChallengeChoice = { title: string; cents: number }
type PlayerId = "antonio" | "andrew"

const PLAYERS: { id: PlayerId; name: string; photo: string }[] = [
  { id: "antonio", name: "Antonio", photo: "/channels/antoniofrerot.png" },
  { id: "andrew", name: "Andrew", photo: "/channels/andrewfrerot.png" },
]

type AccountContextValue = {
  account: PublicAccount | null
  ready: boolean
  refresh: () => Promise<void>
  replaceAccount: (account: PublicAccount) => void
  openAuth: (challenge?: ChallengeChoice) => void
  openRecharge: () => void
  openPurchase: (challenge: ChallengeChoice) => void
}

const AccountContext = createContext<AccountContextValue | null>(null)

export function useAccount() {
  const value = useContext(AccountContext)
  if (!value) throw new Error("Compte indisponible")
  return value
}

type CardPick = { title: string; players: PlayerId[] }

export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<PublicAccount | null>(null)
  const [ready, setReady] = useState(false)
  const [auth, setAuth] = useState<ChallengeChoice | null | false>(false)
  const [recharge, setRecharge] = useState(false)
  const [purchase, setPurchase] = useState<ChallengeChoice | null>(null)
  const [picks, setPicks] = useState<CardPick[]>([])
  const [focus, setFocus] = useState("")
  const [purchaseError, setPurchaseError] = useState("")
  const [buying, setBuying] = useState(false)
  const refreshGeneration = useRef(0)
  const dialogOpen = Boolean((recharge && account) || (purchase && account))
  useDialogScrollLock(dialogOpen)

  function replaceAccount(next: PublicAccount) {
    refreshGeneration.current += 1
    setAccount(next)
    setReady(true)
  }

  async function refresh() {
    const generation = ++refreshGeneration.current
    try {
      const response = await fetch("/api/session", { cache: "no-store" })
      if (!response.ok || generation !== refreshGeneration.current) return
      const payload = (await response.json()) as { account: PublicAccount | null }
      if (generation !== refreshGeneration.current) return
      setAccount(payload.account)
    } catch {
      // Le prochain passage réessaiera.
    } finally {
      if (generation === refreshGeneration.current) setReady(true)
    }
  }

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 12_000)
    return () => window.clearInterval(timer)
  }, [])

  function openAuth(challenge?: ChallengeChoice) {
    setAuth(challenge ?? null)
  }

  function openRecharge() {
    if (!account) {
      setAuth(null)
      return
    }
    setRecharge(true)
  }

  function openPurchase(challenge: ChallengeChoice) {
    if (!account) {
      setAuth(challenge)
      return
    }
    setPurchaseError("")
    setPicks([{ title: challenge.title, players: [] }])
    setFocus(challenge.title)
    setPurchase(challenge)
  }

  function focusCard(title: string) {
    setPurchaseError("")
    setFocus(title)
  }

  function addFocused() {
    setPurchaseError("")
    setPicks((current) => {
      if (current.some((card) => card.title === focus)) return current
      if (challengeStandsAlone(focus) || current.some((card) => challengeStandsAlone(card.title))) return current
      return [...current, { title: focus, players: [] }]
    })
  }

  function removeFocused() {
    setPurchaseError("")
    setPicks((current) => current.filter((card) => card.title !== focus))
  }

  function togglePlayer(id: PlayerId) {
    setPurchaseError("")
    setPicks((current) =>
      current.map((card) => {
        if (card.title !== focus || !challengeChoosesPlayer(card.title)) return card
        const players = card.players.includes(id) ? card.players.filter((item) => item !== id) : [...card.players, id]
        return { ...card, players }
      }),
    )
  }

  async function confirmPurchase() {
    const missingPlayer = picks.some((card) => challengeChoosesPlayer(card.title) && card.players.length === 0)
    if (!purchase || picks.length === 0 || missingPlayer) return
    setBuying(true)
    setPurchaseError("")
    try {
      const response = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cards: picks }),
      })
      const payload = (await response.json()) as { account?: PublicAccount; error?: string }
      if (!response.ok || !payload.account) {
        setPurchaseError(payload.error || "L’achat a échoué. Réessayez.")
        return
      }
      setAccount(payload.account)
      setPurchase(null)
      window.dispatchEvent(new Event("rtul-purchases"))
    } catch {
      setPurchaseError("L’achat a échoué. Réessayez.")
    } finally {
      setBuying(false)
    }
  }

  return (
    <AccountContext.Provider value={{ account, ready, refresh, replaceAccount, openAuth, openRecharge, openPurchase }}>
      <style>{`
        .jeton-amount {
          align-items: center !important;
          line-height: inherit !important;
          vertical-align: middle !important;
        }
        .jeton-icon {
          align-self: auto !important;
          transform: none !important;
        }
        .recharge-dialog .jeton-amount {
          align-items: baseline !important;
          line-height: 1 !important;
          vertical-align: baseline !important;
        }
        .recharge-dialog .jeton-icon {
          align-self: center !important;
          transform: translateY(-0.2em) !important;
        }
      `}</style>
      {children}
      <AccountDialog
        open={auth !== false}
        challenge={auth || null}
        onClose={() => setAuth(false)}
        onReady={(next) => setAccount(next)}
      />
      {recharge && account ? (
        <div className="dialog-layer fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={() => setRecharge(false)} />
          <div role="dialog" aria-modal="true" aria-labelledby="recharge-title" className="recharge-dialog glass-line relative w-full max-w-md rounded-[1.5rem] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs tracking-[0.22em] text-electric uppercase">
                  Solde <JetonAmount count={account.balanceCents} />
                </p>
                <h2 id="recharge-title" className="font-display mt-2 text-4xl tracking-wide">
                  RECHARGER
                </h2>
              </div>
              <button type="button" className="btn btn-quiet min-h-10 px-3" onClick={() => setRecharge(false)}>
                <X className="h-4 w-4" />
                <span className="sr-only">Fermer</span>
              </button>
            </div>
            <p className="mt-4 text-sm leading-6 text-white/75">
              Faites un don avec exactement le pseudo <strong className="text-white">{account.pseudo}</strong>. Le montant reçu est ajouté à votre solde.
            </p>
            <p className="mt-3 text-lg text-white">
              1 € = <JetonAmount count={100} />.
            </p>
            <a href="https://starea.app/antonio" target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6 w-full">
              <Plus className="h-4 w-4" />
              Aller sur la page de don
            </a>
          </div>
        </div>
      ) : null}
      {purchase && account ? (
        <PurchaseDialog
          account={account}
          purchase={purchase}
          picks={picks}
          focus={focus}
          error={purchaseError}
          buying={buying}
          onClose={() => setPurchase(null)}
          onFocus={focusCard}
          onAdd={addFocused}
          onRemove={removeFocused}
          onToggle={togglePlayer}
          onConfirm={() => void confirmPurchase()}
        />
      ) : null}
    </AccountContext.Provider>
  )
}

function PurchaseDialog({
  account,
  purchase,
  picks,
  focus,
  error,
  buying,
  onClose,
  onFocus,
  onAdd,
  onRemove,
  onToggle,
  onConfirm,
}: {
  account: PublicAccount
  purchase: ChallengeChoice
  picks: CardPick[]
  focus: string
  error: string
  buying: boolean
  onClose: () => void
  onFocus: (title: string) => void
  onAdd: () => void
  onRemove: () => void
  onToggle: (id: PlayerId) => void
  onConfirm: () => void
}) {
  const added = picks.some((card) => card.title === focus)
  const focused = picks.find((card) => card.title === focus)
  const asksPlayer = added && challengeChoosesPlayer(focus)
  const players = focused?.players ?? []
  const missingPlayer = picks.some((card) => challengeChoosesPlayer(card.title) && card.players.length === 0)
  const both = picks.some((card) => card.players.length === 2)
  const total = purchaseJetons(
    picks.map((card) => card.title),
    both ? 2 : picks.some((card) => challengeChoosesPlayer(card.title)) ? 1 : 0,
  )
  const enough = account.balanceCents >= total
  const blocked = picks.length === 0 || missingPlayer || !enough || buying
  const row = useRef<HTMLDivElement>(null)
  const pool = challenges.filter((challenge) => (challengeStandsAlone(purchase.title) ? challenge.title === purchase.title : !challengeStandsAlone(challenge.title)))
  const byPrice = (left: (typeof challenges)[number], right: (typeof challenges)[number]) => left.cents - right.cents
  const addedTitles = picks.map((card) => card.title)
  const strip = [
    ...pool.filter((challenge) => addedTitles.includes(challenge.title)).sort(byPrice),
    ...pool.filter((challenge) => !addedTitles.includes(challenge.title)).sort(byPrice),
  ].map((challenge) => challenge.title)
  useEffect(() => {
    row.current?.scrollTo({ left: 0 })
  }, [addedTitles.join("|")])
  return (
    <div className="dialog-layer fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
      <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="achat-title" className="glass-line relative w-full max-w-xl rounded-[1.5rem] p-6">
        <style>{`
          .fusion-row { display: flex !important; flex-wrap: nowrap !important; gap: 0.7rem; overflow-x: auto; overscroll-behavior-x: contain; padding: 0.35rem 0.15rem 0.75rem; }
          .fusion-card { flex: none !important; width: 6.5rem !important; border: 2px solid transparent; border-radius: 0.95rem; background: transparent; padding: 0; }
          .fusion-card.is-selected { border-color: #f5f3ff !important; box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.9) !important; }
          .fusion-card.is-focused:not(.is-selected) { box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.95) !important; }
          .fusion-card.is-selected.is-focused { box-shadow: 0 0 0 3px #f5f3ff, 0 0 0 6px rgba(168, 85, 247, 0.9) !important; }
          .fusion-add, .fusion-remove { display: inline-flex; align-items: center; gap: 0.35rem; flex: none; border: 0; border-radius: 999px; padding: 0.45rem 0.85rem; color: #ffffff; font: inherit; font-size: 0.85rem; font-weight: 650; cursor: pointer; }
          .fusion-add { background: #8b5cf6; }
          .fusion-remove { background: #e11d48; }
          @media (max-width: 767px) {
            .player-pick { position: relative; padding-right: 1.7rem !important; }
            .player-check { position: absolute !important; top: 0.5rem; right: 0.5rem; width: 1.05rem !important; height: 1.05rem !important; }
            .player-check svg { width: 0.7rem !important; height: 0.7rem !important; }
          }
          .challenge-picker .challenge-plate { min-height: 5.4rem !important; padding: 0.5rem 0.45rem 0.55rem !important; }
          .challenge-picker .challenge-title { font-size: 0.58rem !important; }
          .purchase-confirm { justify-content: space-between !important; width: 100% !important; }
        `}</style>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.22em] text-electric uppercase">
                  Solde <JetonAmount count={account.balanceCents} />
                </p>
            <h2 id="achat-title" className="font-display mt-2 text-4xl tracking-wide">
              ACHETER
            </h2>
          </div>
          <button type="button" className="btn btn-quiet min-h-10 px-3" onClick={onClose}>
            <X className="h-4 w-4" />
            <span className="sr-only">Fermer</span>
          </button>
        </div>
        <p className="mt-4 text-lg leading-7 text-white">
          {picks.length > 1
            ? "Ces cartes seront jouées dans la même partie."
            : picks.length === 1
              ? <>Vous êtes sur le point d’acheter « {picks[0].title} ».</>
              : "Ajoutez une carte pour continuer."}
        </p>
        {asksPlayer ? (
          <>
            <p className="mt-5 text-sm text-white">Sélectionner un ou deux joueurs :</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {PLAYERS.map((player) => {
                const selected = players.includes(player.id)
                return (
                  <button
                    key={player.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onToggle(player.id)}
                    className={`player-pick flex items-center gap-3 rounded-2xl border px-3 py-3 text-left ${selected ? "border-[#a855f7] bg-[#8b5cf6]/20" : "border-white/15 bg-white/5"}`}
                  >
                    <img src={player.photo} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                    <span className="min-w-0 flex-1 text-base text-white">{player.name}</span>
                    <span
                      className={`player-check grid h-6 w-6 shrink-0 place-items-center rounded-md border ${selected ? "border-[#c4b5fd] bg-[#8b5cf6] text-white" : "border-white/40 text-transparent"}`}
                      aria-hidden="true"
                    >
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="mt-3 text-sm text-white/60">
              Sélectionner les deux ajoute <JetonAmount count={100} />, une seule fois.
            </p>
          </>
        ) : null}
        <p className="mt-5 text-xs tracking-[0.18em] text-white/55 uppercase">Fusionner des cartes</p>
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="min-w-0 text-sm text-white/60">Faites défiler et choisissez les défis de la même partie.</p>
          <button type="button" className={added ? "fusion-remove" : "fusion-add"} onClick={added ? onRemove : onAdd}>
            {added ? <Trash2 className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
            {added ? "Supprimer" : "Ajouter"}
          </button>
        </div>
        <div className="fusion-row mt-3" ref={row}>
          {strip.map((title) => (
            <ChallengeSelect key={title} title={title} added={addedTitles.includes(title)} focused={title === focus} onChoose={() => onFocus(title)} />
          ))}
        </div>
        {!enough && picks.length > 0 && !missingPlayer ? <p className="mt-3 text-sm text-white">Solde insuffisant. Rechargez votre compte pour acheter cette carte.</p> : null}
        {error ? <p className="mt-3 text-sm text-white">{error}</p> : null}
        <button type="button" className="btn btn-primary purchase-confirm mt-6 w-full" style={{ justifyContent: "space-between" }} disabled={blocked} onClick={onConfirm}>
          <span>{buying ? "Achat…" : picks.length > 1 ? "Acheter ces cartes" : "Acheter cette carte"}</span>
          <JetonAmount count={total} />
        </button>
      </div>
    </div>
  )
}
