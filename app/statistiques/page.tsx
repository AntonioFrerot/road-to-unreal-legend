import type { Metadata } from "next"
import { Suspense } from "react"
import { connection } from "next/server"
import { DonationChart } from "@/components/donation-chart"
import { StatsBand } from "@/components/home-sections"
import { Container, Kicker } from "@/components/ui"
import { loadPublicStats } from "@/lib/stats"

export const metadata: Metadata = {
  title: "Statistiques",
  description: "Dons confirmés, retours au lobby et parties de Road to Unreal Legend.",
}

export default function StatsPage() {
  return (
    <article className="pt-28 pb-24">
      <Container>
        <Kicker index="Live">Chiffres</Kicker>
        <h1 className="font-display text-[clamp(3.4rem,8vw,6.6rem)] leading-[0.84] tracking-[0.03em]">
          STATISTIQUES
        </h1>
        <p className="mt-5 max-w-2xl text-white/68">
          Le total des dons vient des paiements confirmés. Les retours au lobby et les parties se
          règlent dans le fichier de statistiques, faute de source automatique fiable.
        </p>
      </Container>
      <Suspense fallback={<p className="mt-12 px-5 text-center text-sm text-white/50">Chargement…</p>}>
        <Figures />
      </Suspense>
    </article>
  )
}

async function Figures() {
  await connection()
  const stats = await loadPublicStats()
  return (
    <>
      <div className="mt-6">
        <StatsBand stats={stats} detailHref={null} />
      </div>
      <Container>
        <div className="glass-line rounded-[1.5rem] p-5 sm:p-7">
          <DonationChart points={stats.series} />
        </div>
      </Container>
    </>
  )
}
