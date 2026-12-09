"use client"

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { Check, Plus, X } from "lucide-react"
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

type AuthMode = "create" | "login"

type AccountContextValue = {
  account: PublicAccount | null
  ready: boolean
  wheelEnabled: boolean
  refresh: () => Promise<void>
  replaceAccount: (account: PublicAccount) => void
  openAuth: (challenge?: ChallengeChoice, mode?: AuthMode) => void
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
  const [wheelEnabled, setWheelEnabled] = useState(true)
  const [ready, setReady] = useState(false)
  const [auth, setAuth] = useState<ChallengeChoice | null | false>(false)
  const [authMode, setAuthMode] = useState<AuthMode>("create")
  const [recharge, setRecharge] = useState(false)
  const [purchase, setPurchase] = useState<ChallengeChoice | null>(null)
  const [picks, setPicks] = useState<CardPick[]>([])
  const [drafts, setDrafts] = useState<Record<string, PlayerId[]>>({})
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
      const payload = (await response.json()) as { account: PublicAccount | null; wheelEnabled?: boolean }
      if (generation !== refreshGeneration.current) return
      setAccount(payload.account)
      if (typeof payload.wheelEnabled === "boolean") setWheelEnabled(payload.wheelEnabled)
    } catch {
      // Le prochain passage réessaiera.
    } finally {
      if (generation === refreshGeneration.current) setReady(true)
    }
  }

  useEffect(() => {
    // Une seule lecture au chargement de la page (pas de polling).
    void refresh()
  }, [])

  function openAuth(challenge?: ChallengeChoice, mode: AuthMode = "create") {
    setAuthMode(mode)
    setAuth(challenge ?? null)
  }

  function openRecharge() {
    if (!account) {
      setAuthMode("create")
      setAuth(null)
      return
    }
    setRecharge(true)
  }

  function openPurchase(challenge: ChallengeChoice) {
    if (!account) {
      setAuthMode("create")
      setAuth(challenge)
      return
    }
    setPurchaseError("")
    setDrafts({})
    setPicks(challengeChoosesPlayer(challenge.title) ? [] : [{ title: challenge.title, players: [] }])
    setFocus(challenge.title)
    setPurchase(challenge)
  }

  function focusCard(title: string) {
    setPurchaseError("")
    setFocus(title)
  }

  function addCard(title: string, players: PlayerId[]) {
    setPurchaseError("")
    setFocus(title)
    const chosen = challengeChoosesPlayer(title) ? players : []
    setPicks((current) => {
      if (current.some((card) => card.title === title)) {
        return current.map((card) => (card.title === title ? { ...card, players: chosen } : card))
      }
      if (challengeStandsAlone(title) || current.some((card) => challengeStandsAlone(card.title))) return current
      return [...current, { title, players: chosen }]
    })
  }

  function removeCard(title: string) {
    setPurchaseError("")
    const remaining = picks.filter((card) => card.title !== title)
    setPicks(remaining)
    setDrafts((current) => {
      const next = { ...current }
      delete next[title]
      return next
    })
    setFocus((focused) => {
      if (focused !== title) return focused
      // Cartes sans joueurs : ne pas ouvrir la sélection joueurs après suppression.
      if (!challengeChoosesPlayer(title)) {
        return remaining.find((card) => !challengeChoosesPlayer(card.title))?.title ?? ""
      }
      return remaining[0]?.title ?? ""
    })
  }

  function togglePlayer(id: PlayerId) {
    if (!focus || !challengeChoosesPlayer(focus)) return
    setPurchaseError("")
    const existing = picks.find((card) => card.title === focus)
    const base = existing?.players ?? drafts[focus] ?? []
    const players = base.includes(id) ? base.filter((item) => item !== id) : [...base, id]
    setDrafts((current) => ({ ...current, [focus]: players }))
    if (players.length === 0) {
      setPicks((current) => current.filter((card) => card.title !== focus))
      return
    }
    setPicks((current) => {
      if (current.some((card) => card.title === focus)) {
        return current.map((card) => (card.title === focus ? { ...card, players } : card))
      }
      if (challengeStandsAlone(focus) || current.some((card) => challengeStandsAlone(card.title))) return current
      return [...current, { title: focus, players }]
    })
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
    <AccountContext.Provider
      value={{ account, ready, wheelEnabled, refresh, replaceAccount, openAuth, openRecharge, openPurchase }}
    >
      <style>{`
        .jeton-amount {
          align-items: center !important;
          line-height: 1 !important;
          vertical-align: -0.12em !important;
        }
        .jeton-icon {
          align-self: center !important;
          transform: none !important;
          translate: 0 -0.02em !important;
        }
        .player-bonus-hint .jeton-amount {
          vertical-align: -0.08em !important;
        }
        .player-bonus-hint .jeton-icon {
          width: 1em !important;
          height: 1em !important;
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
        @keyframes recharge-important-blink {
          0%,
          100% {
            border-color: #fb7185;
            box-shadow: 0 0 0 0 #fb7185, 0 0 18px rgba(251, 113, 133, 0.65);
          }
          50% {
            border-color: #ffffff;
            box-shadow: 0 0 0 2px #ffffff, 0 0 22px rgba(255, 255, 255, 0.55);
          }
        }
        .recharge-important {
          border: 3px solid #fb7185 !important;
          background: rgba(251, 113, 133, 0.22) !important;
          animation: recharge-important-blink 0.7s steps(2, end) infinite !important;
        }
        @keyframes recharge-pseudo-rainbow {
          0% {
            color: #ff0040;
            text-shadow: 0 0 8px #ff0040;
          }
          16% {
            color: #ff8c00;
            text-shadow: 0 0 8px #ff8c00;
          }
          33% {
            color: #ffe600;
            text-shadow: 0 0 8px #ffe600;
          }
          50% {
            color: #22c55e;
            text-shadow: 0 0 8px #22c55e;
          }
          66% {
            color: #38bdf8;
            text-shadow: 0 0 8px #38bdf8;
          }
          83% {
            color: #a855f7;
            text-shadow: 0 0 8px #a855f7;
          }
          100% {
            color: #ff0040;
            text-shadow: 0 0 8px #ff0040;
          }
        }
        @keyframes recharge-pseudo-wave {
          0%,
          60%,
          100% {
            transform: translateY(0);
          }
          30% {
            transform: translateY(-0.18em);
          }
        }
        .recharge-pseudo {
          display: inline-flex;
          font-weight: 900;
          white-space: pre;
        }
        .recharge-pseudo-letter {
          display: inline-block;
          animation:
            recharge-pseudo-rainbow 3.6s linear infinite,
            recharge-pseudo-wave 1.4s ease-in-out infinite;
        }
      `}</style>
      {children}
      <AccountDialog
        open={auth !== false}
        challenge={auth || null}
        initialMode={authMode}
        onClose={() => setAuth(false)}
        onReady={(next) => setAccount(next)}
      />
      {recharge && account ? (
        <div className="dialog-layer fixed inset-0 z-50 flex overflow-y-auto p-4">
          <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={() => setRecharge(false)} />
          <div role="dialog" aria-modal="true" aria-labelledby="recharge-title" className="recharge-dialog glass-line relative m-auto w-full max-w-md rounded-[1.5rem] p-6">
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
            <div className="recharge-important mt-4 rounded-2xl px-4 py-3 text-center uppercase tracking-[0.04em]">
              <p className="text-xs font-extrabold tracking-[0.22em] text-rose-100">Très important</p>
              <p className="mt-2 text-sm leading-6 font-bold text-white">
                Faites un don avec exactement le pseudo{" "}
                <span className="recharge-pseudo" aria-label={account.pseudo}>
                  {Array.from(account.pseudo).map((letter, index) => (
                    <span
                      key={`${letter}-${index}`}
                      className="recharge-pseudo-letter"
                      style={{ animationDelay: `${index * 0.12}s, ${index * 0.12}s` }}
                      aria-hidden="true"
                    >
                      {letter}
                    </span>
                  ))}
                </span>
                .
              </p>
            </div>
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
          drafts={drafts}
          focus={focus}
          error={purchaseError}
          buying={buying}
          onClose={() => setPurchase(null)}
          onFocus={focusCard}
          onCommit={addCard}
          onRemove={removeCard}
          onToggle={togglePlayer}
          onConfirm={() => void confirmPurchase()}
        />
      ) : null}
    </AccountContext.Provider>
  )
}

function PlayerChoices({ players, onToggle, glow }: { players: PlayerId[]; onToggle: (id: PlayerId) => void; glow: boolean }) {
  return (
    <>
      <p className="text-sm text-white">Sélectionner un ou deux joueurs :</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {PLAYERS.map((player) => {
          const selected = players.includes(player.id)
          return (
            <button
              key={player.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onToggle(player.id)}
              className={`player-pick flex items-center gap-3 rounded-2xl border px-3 py-3 text-left ${selected ? "border-[#a855f7] bg-[#8b5cf6]/20" : "border-white/15 bg-white/5"}${glow ? " is-call" : ""}`}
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
      <p className="player-bonus-hint mt-3 text-sm text-white/60">
        Sélectionner les deux ajoute <JetonAmount count={100} />.
      </p>
    </>
  )
}

function PurchaseDialog({
  account,
  purchase,
  picks,
  drafts,
  focus,
  error,
  buying,
  onClose,
  onFocus,
  onCommit,
  onRemove,
  onToggle,
  onConfirm,
}: {
  account: PublicAccount
  purchase: ChallengeChoice
  picks: CardPick[]
  drafts: Record<string, PlayerId[]>
  focus: string
  error: string
  buying: boolean
  onClose: () => void
  onFocus: (title: string) => void
  onCommit: (title: string, players: PlayerId[]) => void
  onRemove: (title: string) => void
  onToggle: (id: PlayerId) => void
  onConfirm: () => void
}) {
  const focused = picks.find((card) => card.title === focus)
  const asksPlayer = Boolean(focus) && challengeChoosesPlayer(focus)
  const players = focused?.players ?? drafts[focus] ?? []
  const needsPlayerChoice = asksPlayer && players.length === 0
  const missingPlayer = picks.some((card) => challengeChoosesPlayer(card.title) && card.players.length === 0)
  const total = purchaseJetons(picks)
  const enough = account.balanceCents >= total
  const blocked = picks.length === 0 || missingPlayer || !enough || buying
  const row = useRef<HTMLDivElement>(null)
  const playersRef = useRef<HTMLElement>(null)
  const [pulse, setPulse] = useState(0)
  const pool = challenges.filter((challenge) => (challengeStandsAlone(purchase.title) ? challenge.title === purchase.title : !challengeStandsAlone(challenge.title)))
  const byPrice = (left: (typeof challenges)[number], right: (typeof challenges)[number]) => left.cents - right.cents
  const addedTitles = picks.map((card) => card.title)
  const rest = pool.filter((challenge) => challenge.title !== purchase.title)
  const strip = [
    purchase.title,
    ...rest.filter((challenge) => addedTitles.includes(challenge.title)).sort(byPrice).map((challenge) => challenge.title),
    ...rest.filter((challenge) => !addedTitles.includes(challenge.title)).sort(byPrice).map((challenge) => challenge.title),
  ]
  useEffect(() => {
    row.current?.scrollTo({ left: 0 })
  }, [addedTitles.join("|")])
  useEffect(() => {
    if (pulse === 0) return
    playersRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [pulse])
  function tryAdd(title: string) {
    const chosen = picks.find((card) => card.title === title)?.players ?? drafts[title] ?? []
    if (challengeChoosesPlayer(title) && chosen.length === 0) {
      onFocus(title)
      setPulse((current) => current + 1)
      return
    }
    onCommit(title, chosen)
  }
  function chooseCard(title: string) {
    onFocus(title)
    if (!challengeChoosesPlayer(title)) {
      const already = picks.some((card) => card.title === title)
      if (!already) onCommit(title, [])
      return
    }
    const chosen = picks.find((card) => card.title === title)?.players ?? drafts[title] ?? []
    if (chosen.length === 0) setPulse((current) => current + 1)
  }
  return (
    <div className="dialog-layer fixed inset-0 z-50 flex overflow-y-auto p-4">
      <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="achat-title" className="glass-line relative m-auto w-full max-w-xl rounded-[1.5rem] p-6">
        <style>{`
          .fusion-row { display: flex !important; flex-wrap: nowrap !important; gap: 0.85rem; overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x mandatory; padding: 0.45rem 0.35rem 0.9rem; }
          .fusion-card { position: relative; flex: none !important; width: 16.7rem; scroll-snap-align: start; border: 2px solid transparent !important; border-radius: 1.35rem !important; box-shadow: none !important; background: transparent !important; }
          .fusion-card.is-selected { border-color: transparent !important; box-shadow: none !important; }
          .fusion-card.is-focused { border-color: #f5f3ff !important; box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.9) !important; }
          .fusion-face { position: relative; display: block; width: 100%; border: 0; border-radius: calc(1.35rem - 2px); background: transparent; padding: 0; color: inherit; text-align: left; cursor: pointer; outline: none; overflow: hidden; }
          .fusion-check { position: absolute; top: 0.75rem; left: 0.75rem; z-index: 3; display: grid; width: 1.9rem; height: 1.9rem; place-items: center; border-radius: 999px; background: #22c55e; color: #ffffff; pointer-events: none; }
          .fusion-check svg { width: 1.15rem; height: 1.15rem; }
          .fusion-card-players { position: absolute; top: calc(2.85rem + 3px); left: 0.75rem; z-index: 3; display: flex; align-items: center; pointer-events: none; }
          .fusion-card-player { display: block; width: 1.485rem !important; height: 1.485rem !important; max-width: none !important; max-height: none !important; border-radius: 50% !important; object-fit: cover !important; border: 1.5px solid rgba(255, 255, 255, 0.88); box-shadow: 0 4px 10px rgba(0, 0, 0, 0.35); background: rgba(8, 8, 15, 0.55); }
          .fusion-card-player + .fusion-card-player { margin-left: -0.38rem; }
          .fusion-action { position: absolute; top: 0.75rem; left: 0.75rem; z-index: 4; display: inline-flex; align-items: center; gap: 0.35rem; border: 0; border-radius: 999px; padding: 0.42rem 0.75rem; color: #ffffff; font: inherit; font-size: 0.78rem; font-weight: 700; cursor: pointer; }
          .fusion-card.is-selected .fusion-action { left: 3.05rem; }
          .fusion-action svg { width: 0.95rem; height: 0.95rem; }
          .fusion-action.is-add {
            background: linear-gradient(135deg, #a855f7, #8b5cf6 54%, #38bdf8);
            box-shadow: 0 10px 22px rgba(139, 92, 246, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.28);
          }
          .fusion-action.is-remove { background: #e11d48; }
          .fusion-stage { display: block; width: 100%; }
          .fusion-stage .challenge-body, .fusion-stage:hover .challenge-body { transform: none !important; box-shadow: none !important; }
          .fusion-stage .challenge-plate { min-height: 13.5rem !important; padding: 1.2rem 1.2rem 1.25rem !important; border-radius: calc(1.35rem - 2px) !important; clip-path: none !important; box-shadow: none !important; border: 0 !important; }
          .fusion-stage .challenge-title { max-width: 22ch !important; font-size: 1.02rem !important; line-height: 1.35 !important; }
          .fusion-stage .challenge-motif { top: 0.9rem !important; right: 0.95rem !important; width: 2.7rem !important; height: 2.7rem !important; max-width: none !important; max-height: none !important; }
          .fusion-stage .challenge-motif.challenge-motif-xl { top: 0.35rem !important; right: 0.35rem !important; width: 5.4rem !important; height: 5.4rem !important; }
          @media (max-width: 767px) {
            .fusion-card { width: 10.625rem; }
            .fusion-check { top: 0.4rem; left: 0.4rem; width: 1.35rem; height: 1.35rem; }
            .fusion-check svg { width: 0.85rem; height: 0.85rem; }
            .fusion-card-players { top: calc(1.9rem + 3px); left: 0.4rem; }
            .fusion-card-player { width: 1.1rem !important; height: 1.1rem !important; }
            .fusion-card-player + .fusion-card-player { margin-left: -0.3rem; }
            .fusion-action { top: 0.35rem; left: 0.35rem; gap: 0.2rem; padding: 0.22rem 0.42rem; font-size: 0.58rem; }
            .fusion-action svg { width: 0.72rem; height: 0.72rem; }
            .fusion-card.is-selected .fusion-action { left: 1.95rem; }
            .fusion-stage .challenge-plate { min-height: 8.5rem !important; padding: 0.85rem 0.4rem 0.9rem !important; }
            .fusion-stage .challenge-title { font-size: 0.78rem !important; }
            .fusion-stage .challenge-motif { top: 0.55rem !important; right: 0.55rem !important; width: 1.7rem !important; height: 1.7rem !important; }
            .fusion-stage .challenge-motif.challenge-motif-xl { top: 0.2rem !important; right: 0.2rem !important; width: 3.4rem !important; height: 3.4rem !important; }
          }
          @media (max-width: 767px) {
            .player-pick { position: relative; padding-right: 1.7rem !important; }
            .player-check { position: absolute !important; top: 0.5rem; right: 0.5rem; width: 1.05rem !important; height: 1.05rem !important; }
            .player-check svg { width: 0.7rem !important; height: 0.7rem !important; }
          }
          .player-section { margin-top: 1.25rem; border: 2px solid transparent; border-radius: 1.35rem; padding: 0.9rem 0.85rem 0.85rem; }
          .player-section.is-needed { animation: player-needed 0.7s ease-in-out 3; }
          .player-pick.is-call {
            box-shadow: 0 0 0 1px rgba(245, 243, 255, 0.2), 0 0 0 0 rgba(168, 85, 247, 0);
            animation: player-call 1.2s ease-in-out infinite;
          }
          .player-pick.is-call[aria-pressed="true"] {
            box-shadow: 0 0 0 1px rgba(245, 243, 255, 0.45), 0 0 20px rgba(168, 85, 247, 0.4);
            animation: none;
          }
          @keyframes player-needed {
            0%, 100% { border-color: transparent; box-shadow: none; }
            35%, 65% { border-color: #f5f3ff; box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.9); }
          }
          @keyframes player-call {
            0%, 100% { box-shadow: 0 0 0 1px rgba(245, 243, 255, 0.2), 0 0 0 0 rgba(168, 85, 247, 0); }
            50% { box-shadow: 0 0 0 1px rgba(245, 243, 255, 0.45), 0 0 18px rgba(168, 85, 247, 0.42); }
          }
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
        {picks.length > 1 ? <p className="mt-4 text-lg leading-7 text-white">Ces cartes seront jouées dans la même partie.</p> : null}
        {asksPlayer ? (
          <section key={pulse} ref={playersRef} className={`player-section${pulse > 0 ? " is-needed" : ""}`}>
            <PlayerChoices
              players={players}
              glow={needsPlayerChoice}
              onToggle={(id) => {
                setPulse(0)
                onToggle(id)
              }}
            />
          </section>
        ) : null}
        <p className="mt-5 text-xs tracking-[0.18em] text-white/55 uppercase">Fusionner des cartes</p>
        <div className="fusion-row mt-3" ref={row}>
          {strip.map((title) => (
            <ChallengeSelect
              key={title}
              title={title}
              added={addedTitles.includes(title)}
              focused={title === focus}
              players={picks.find((card) => card.title === title)?.players}
              onChoose={() => chooseCard(title)}
              onAdd={() => tryAdd(title)}
              onRemove={() => onRemove(title)}
            />
          ))}
        </div>
        {!enough && picks.length > 0 && !missingPlayer ? <p className="mt-3 text-sm text-white">Solde insuffisant. Rechargez votre compte pour acheter cette carte.</p> : null}
        {error ? <p className="mt-3 text-sm text-white">{error}</p> : null}
        <button type="button" className="btn btn-primary purchase-confirm mt-6 w-full" style={{ justifyContent: "space-between" }} disabled={blocked} onClick={onConfirm}>
          <span>{buying ? "Achat…" : picks.length > 1 ? "Acheter ces cartes" : "Acheter cette carte"}</span>
          {picks.length > 0 ? <JetonAmount count={total} /> : null}
        </button>
      </div>
    </div>
  )
}
