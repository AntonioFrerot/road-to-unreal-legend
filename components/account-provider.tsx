"use client"

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { Plus, X } from "lucide-react"
import { AccountDialog } from "@/components/account-dialog"
import { ChallengeSelect } from "@/components/challenge-cards"
import { challengeChoosesPlayer, challenges, purchaseJetons } from "@/config/challenges"
import { JetonAmount } from "@/components/jeton-amount"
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

export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<PublicAccount | null>(null)
  const [ready, setReady] = useState(false)
  const [auth, setAuth] = useState<ChallengeChoice | null | false>(false)
  const [recharge, setRecharge] = useState(false)
  const [purchase, setPurchase] = useState<ChallengeChoice | null>(null)
  const [players, setPlayers] = useState<PlayerId[]>([])
  const [titles, setTitles] = useState<string[]>([])
  const [purchaseError, setPurchaseError] = useState("")
  const [buying, setBuying] = useState(false)
  const refreshGeneration = useRef(0)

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
    setPlayers([])
    setTitles([challenge.title])
    setPurchase(challenge)
  }

  function toggleTitle(title: string) {
    setPurchaseError("")
    setTitles((current) => {
      if (current.includes(title)) {
        if (current.length === 1) return current
        return current.filter((item) => item !== title)
      }
      return [...current, title]
    })
  }

  function togglePlayer(id: PlayerId) {
    setPurchaseError("")
    setPlayers((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  async function confirmPurchase() {
    const needsPlayer = titles.some((title) => challengeChoosesPlayer(title))
    if (!purchase || titles.length === 0 || (needsPlayer && players.length === 0)) return
    setBuying(true)
    setPurchaseError("")
    try {
      const response = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titles, players }),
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
      {children}
      <AccountDialog
        open={auth !== false}
        challenge={auth || null}
        onClose={() => setAuth(false)}
        onReady={(next) => setAccount(next)}
      />
      {recharge && account ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={() => setRecharge(false)} />
          <div role="dialog" aria-modal="true" aria-labelledby="recharge-title" className="glass-line relative w-full max-w-md rounded-[1.5rem] p-6">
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
          titles={titles}
          players={players}
          error={purchaseError}
          buying={buying}
          onClose={() => setPurchase(null)}
          onToggle={togglePlayer}
          onToggleTitle={toggleTitle}
          onConfirm={() => void confirmPurchase()}
        />
      ) : null}
    </AccountContext.Provider>
  )
}

function PurchaseDialog({
  account,
  purchase,
  titles,
  players,
  error,
  buying,
  onClose,
  onToggle,
  onToggleTitle,
  onConfirm,
}: {
  account: PublicAccount
  purchase: ChallengeChoice
  titles: string[]
  players: PlayerId[]
  error: string
  buying: boolean
  onClose: () => void
  onToggle: (id: PlayerId) => void
  onToggleTitle: (title: string) => void
  onConfirm: () => void
}) {
  const chosen = titles.length > 0 ? titles : [purchase.title]
  const choosesPlayer = chosen.some((title) => challengeChoosesPlayer(title))
  const total = purchaseJetons(chosen, choosesPlayer ? players.length : 0)
  const enough = account.balanceCents >= total
  const blocked = (choosesPlayer && players.length === 0) || !enough || buying
  const strip = [purchase.title, ...challenges.map((challenge) => challenge.title).filter((title) => title !== purchase.title)]
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
      <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="achat-title" className="glass-line relative w-full max-w-xl rounded-[1.5rem] p-6">
        <style>{`
          .fusion-row { display: flex !important; flex-wrap: nowrap !important; gap: 0.7rem; overflow-x: auto; overscroll-behavior-x: contain; padding: 0.35rem 0.15rem 0.75rem; }
          .fusion-card { flex: none !important; width: 6.5rem !important; border: 2px solid transparent; border-radius: 0.95rem; background: transparent; padding: 0; }
          .fusion-card.is-selected { border-color: #f5f3ff !important; box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.9) !important; }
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
          {chosen.length > 1
            ? "Ces cartes seront jouées dans la même partie."
            : <>Vous êtes sur le point d’acheter « {purchase.title} ».</>}
        </p>
        {choosesPlayer ? (
          <>
            <p className="mt-5 text-xs tracking-[0.18em] text-white/55 uppercase">Joueur</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {PLAYERS.map((player) => {
                const selected = players.includes(player.id)
                return (
                  <button
                    key={player.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onToggle(player.id)}
                    className={`flex items-center gap-3 rounded-2xl border px-3 py-3 text-left ${selected ? "border-[#a855f7] bg-[#8b5cf6]/20" : "border-white/15 bg-white/5"}`}
                  >
                    <img src={player.photo} alt="" className="h-11 w-11 rounded-full object-cover" />
                    <span className="text-base text-white">{player.name}</span>
                  </button>
                )
              })}
            </div>
            <p className="mt-3 text-sm text-white/60">
              Sélectionner les deux ajoute <JetonAmount count={100} /> par carte concernée.
            </p>
            {players.length === 0 ? <p className="mt-3 text-sm text-white">Choisissez Antonio, Andrew, ou les deux.</p> : null}
          </>
        ) : null}
        <p className="mt-5 text-xs tracking-[0.18em] text-white/55 uppercase">Fusionner des cartes</p>
        <p className="mt-2 text-sm text-white/60">Faites défiler et choisissez les défis de la même partie.</p>
        <div className="fusion-row mt-3">
          {strip.map((title) => (
            <ChallengeSelect key={title} title={title} selected={chosen.includes(title)} onToggle={() => onToggleTitle(title)} />
          ))}
        </div>
        {!enough && (!choosesPlayer || players.length > 0) ? <p className="mt-3 text-sm text-white">Solde insuffisant. Rechargez votre compte pour acheter cette carte.</p> : null}
        {error ? <p className="mt-3 text-sm text-white">{error}</p> : null}
        <button type="button" className="btn btn-primary purchase-confirm mt-6 w-full" style={{ justifyContent: "space-between" }} disabled={blocked} onClick={onConfirm}>
          <span>{buying ? "Achat…" : chosen.length > 1 ? "Acheter ces cartes" : "Acheter cette carte"}</span>
          <JetonAmount count={total} />
        </button>
      </div>
    </div>
  )
}
