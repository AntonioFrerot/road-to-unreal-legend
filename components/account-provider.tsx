"use client"

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { Plus, X } from "lucide-react"
import { AccountDialog } from "@/components/account-dialog"
import { challengeChoosesPlayer } from "@/config/challenges"
import { JetonAmount } from "@/components/jeton-amount"
import { cardJetons } from "@/lib/text"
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
    setPurchase(challenge)
  }

  function togglePlayer(id: PlayerId) {
    setPurchaseError("")
    setPlayers((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  async function confirmPurchase() {
    if (!purchase || (challengeChoosesPlayer(purchase.title) && players.length === 0)) return
    setBuying(true)
    setPurchaseError("")
    try {
      const response = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: purchase.title, players }),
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
          players={players}
          error={purchaseError}
          buying={buying}
          onClose={() => setPurchase(null)}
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
  players,
  error,
  buying,
  onClose,
  onToggle,
  onConfirm,
}: {
  account: PublicAccount
  purchase: ChallengeChoice
  players: PlayerId[]
  error: string
  buying: boolean
  onClose: () => void
  onToggle: (id: PlayerId) => void
  onConfirm: () => void
}) {
  const choosesPlayer = challengeChoosesPlayer(purchase.title)
  const total = cardJetons(purchase.cents) + (choosesPlayer && players.length === 2 ? 100 : 0)
  const enough = account.balanceCents >= total
  const blocked = (choosesPlayer && players.length === 0) || !enough || buying
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
      <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="achat-title" className="glass-line relative w-full max-w-md rounded-[1.5rem] p-6">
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
          Vous êtes sur le point d’acheter « {purchase.title} » pour <JetonAmount count={total} />.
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
              Sélectionner les deux ajoute <JetonAmount count={100} />.
            </p>
            {players.length === 0 ? <p className="mt-3 text-sm text-white">Choisissez Antonio, Andrew, ou les deux.</p> : null}
          </>
        ) : null}
        {!enough && (!choosesPlayer || players.length > 0) ? <p className="mt-3 text-sm text-white">Solde insuffisant. Rechargez votre compte pour acheter cette carte.</p> : null}
        {error ? <p className="mt-3 text-sm text-white">{error}</p> : null}
        <button type="button" className="btn btn-primary mt-6 w-full" disabled={blocked} onClick={onConfirm}>
          {buying ? "Achat…" : "Acheter cette carte"}
        </button>
      </div>
    </div>
  )
}
