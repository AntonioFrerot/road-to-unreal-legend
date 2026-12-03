import type { Metadata } from "next"
import { Suspense } from "react"
import { connection } from "next/server"
import { ChallengeGallery } from "@/components/challenge-cards"
import { StareaHistory } from "@/components/starea-history"
import { Container } from "@/components/ui"
import { syncStareaHistory } from "@/lib/starea"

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
        <aside className="mx-auto mt-8 max-w-3xl rounded-2xl border border-white/15 bg-[rgba(8,8,15,0.84)] px-6 py-5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md">
          <p className="text-xs tracking-[0.22em] text-electric">IMPORTANT</p>
          <p className="mt-3 text-base leading-relaxed text-white/85 md:text-lg">
            Lorsque vous payez, le montant doit être exactement le même que celui de la carte que vous souhaitez
            acheter, au risque d’acheter une autre carte. (Augmentez le prix en bas de la page à droite de l’icône 🔥)
          </p>
        </aside>
        <div className="mt-10">
          <ChallengeGallery />
        </div>
        <div className="mx-auto mt-14 max-w-xl">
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
  const donations = await syncStareaHistory()
  return <StareaHistory initial={donations} />
}
