"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { Plus, X } from "lucide-react"
import { AccountDialog } from "@/components/account-dialog"
import { formatEuro } from "@/lib/text"
import type { PublicAccount } from "@/lib/public-account"

type ChallengeChoice = { title: string; cents: number }

type AccountContextValue = {
  account: PublicAccount | null
  ready: boolean
  refresh: () => Promise<void>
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
  const [purchaseError, setPurchaseError] = useState("")
  const [buying, setBuying] = useState(false)

  async function refresh() {
    try {
      const response = await fetch("/api/session", { cache: "no-store" })
      if (!response.ok) return
      const payload = (await response.json()) as { account: PublicAccount | null }
      setAccount(payload.account)
    } catch {
      // Le prochain passage réessaiera.
    } finally {
      setReady(true)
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
    setPurchase(challenge)
  }

  async function confirmPurchase() {
    if (!purchase) return
    setBuying(true)
    setPurchaseError("")
    try {
      const response = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: purchase.title }),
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
    <AccountContext.Provider value={{ account, ready, refresh, openAuth, openRecharge, openPurchase }}>
      {children}
      <AccountDialog
        open={auth !== false}
        challenge={auth || null}
        onClose={() => setAuth(false)}
        onReady={(next) => setAccount(next)}
      />
      {recharge && account ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={() => setRecharge(false)} />
          <div role="dialog" aria-modal="true" aria-labelledby="recharge-title" className="glass-line relative w-full max-w-md rounded-[1.5rem] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs tracking-[0.22em] text-electric uppercase">Solde {formatEuro(account.balanceCents)}</p>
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
            <a href="https://starea.app/antonio" target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6 w-full">
              <Plus className="h-4 w-4" />
              Aller sur la page de don
            </a>
          </div>
        </div>
      ) : null}
      {purchase && account ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={() => setPurchase(null)} />
          <div role="dialog" aria-modal="true" aria-labelledby="achat-title" className="glass-line relative w-full max-w-md rounded-[1.5rem] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs tracking-[0.22em] text-electric uppercase">Solde {formatEuro(account.balanceCents)}</p>
                <h2 id="achat-title" className="font-display mt-2 text-4xl tracking-wide">
                  ACHETER
                </h2>
              </div>
              <button type="button" className="btn btn-quiet min-h-10 px-3" onClick={() => setPurchase(null)}>
                <X className="h-4 w-4" />
                <span className="sr-only">Fermer</span>
              </button>
            </div>
            <p className="mt-4 text-lg text-white">
              {account.pseudo} achète « {purchase.title} » pour {formatEuro(purchase.cents)}.
            </p>
            {purchaseError ? <p className="mt-4 text-sm text-white">{purchaseError}</p> : null}
            <button type="button" className="btn btn-primary mt-6 w-full" disabled={buying} onClick={() => void confirmPurchase()}>
              {buying ? "Achat…" : "Acheter cette carte"}
            </button>
          </div>
        </div>
      ) : null}
    </AccountContext.Provider>
  )
}
