"use client"

import { useAccount } from "@/components/account-provider"

export function DonateNotice() {
  const { account, ready } = useAccount()

  return (
    <aside className="mx-auto mt-8 max-w-3xl rounded-2xl border border-white/15 bg-[rgba(8,8,15,0.84)] px-6 py-5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md">
      <p className="text-xs tracking-[0.22em] text-electric">IMPORTANT</p>
      <p className="mt-3 text-base leading-relaxed text-white/85 md:text-lg">
        {ready && account ? (
          <>
            Sur la page de don, indiquez exactement le pseudo <strong className="text-white">{account.pseudo}</strong>. Le montant reçu est ensuite ajouté à votre solde.
          </>
        ) : (
          <>
            Sur la page de don, indiquez exactement le pseudo que vous utiliserez pour créer votre compte sur ce site.
          </>
        )}
      </p>
    </aside>
  )
}
