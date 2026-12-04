import type { Metadata } from "next"
import { Suspense } from "react"
import { connection } from "next/server"
import { ChallengeGallery } from "@/components/challenge-cards"
import { DonateNotice } from "@/components/donate-notice"
import { PurchaseHistory } from "@/components/starea-history"
import { Container } from "@/components/ui"
import { listPurchases } from "@/lib/accounts"
import { syncBalances } from "@/lib/sync-balance"

export const metadata: Metadata = {
  title: "Faire un don",
  description: "Choisis un défi et paie pour que les streamers le réalisent.",
}

export default function DonatePage() {
  return (
    <article className="pt-28 pb-24">
      <Container>
        <p className="text-center text-xs tracking-[0.22em] text-electric uppercase">Choisis un défi</p>
        <h1 className="font-display mt-3 text-center text-[clamp(2.4rem,6vw,4.6rem)] leading-[0.9] tracking-[0.03em]">
          SOIS AUX COMMANDES
        </h1>
        <DonateNotice />
        <div className="mt-10">
          <ChallengeGallery />
        </div>
        <div className="mx-auto mt-14 w-full max-w-5xl">
          <Suspense fallback={<p className="text-white/55">Chargement de l’historique…</p>}>
            <History />
          </Suspense>
        </div>
      </Container>
    </article>
  )
}

async function History() {
  await connection()
  await syncBalances()
  const purchases = await listPurchases()
  return <PurchaseHistory initial={purchases} />
}
