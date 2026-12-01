import type { Metadata } from "next"
import { Suspense } from "react"
import { connection } from "next/server"
import { DonateDesk } from "@/components/donate-desk"
import { SabotageScale } from "@/components/sabotage"
import { Container, Kicker } from "@/components/ui"
import { loadPaymentDesk } from "@/lib/payments"

export const metadata: Metadata = {
  title: "Sabotez notre progression",
  description:
    "Contribuez à Road to Unreal Legend. Les dons confirmés pourront compliquer le live selon un barème annoncé.",
}

export default function DonatePage({
  searchParams,
}: {
  searchParams: Promise<{ annule?: string }>
}) {
  return (
    <article className="pt-28 pb-24">
      <Container>
        <Kicker index="Dons">L’impact</Kicker>
        <h1 className="font-display max-w-4xl text-[clamp(3.4rem,8vw,6.8rem)] leading-[0.84] tracking-[0.03em]">
          SABOTEZ NOTRE PROGRESSION
        </h1>
        <div className="mt-6 max-w-2xl space-y-4 text-base leading-7 text-white/72">
          <p>
            Un don est une contribution volontaire au live. Lorsqu’un barème est publié, certains
            montants peuvent obliger les joueurs à retourner au lobby et à perdre des pourcentages.
          </p>
          <p>
            Tant que ce barème n’est pas annoncé, aucun don ne déclenche d’action automatique. Seuls
            les paiements confirmés côté serveur entrent dans le classement.
          </p>
        </div>
        <div className="mt-10">
          <SabotageScale />
        </div>
        <div className="mt-8">
          <Suspense fallback={<p className="text-sm text-white/50">Chargement des moyens de paiement…</p>}>
            <Desk searchParams={searchParams} />
          </Suspense>
        </div>
      </Container>
    </article>
  )
}

async function Desk({ searchParams }: { searchParams: Promise<{ annule?: string }> }) {
  await connection()
  const [params, desk] = await Promise.all([searchParams, loadPaymentDesk()])
  return <DonateDesk {...desk} cancelled={params.annule === "1"} />
}
