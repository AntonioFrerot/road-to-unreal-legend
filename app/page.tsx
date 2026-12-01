import { Suspense } from "react"
import { connection } from "next/server"
import {
  Concept,
  Finale,
  Hero,
  PodiumPreview,
  StatsBand,
  SupportRail,
} from "@/components/home-sections"
import { loadPaymentDesk } from "@/lib/payments"
import { loadPublicStats } from "@/lib/stats"

export default function HomePage() {
  return (
    <>
      <Hero />
      <Concept />
      <Suspense fallback={<p className="px-5 py-24 text-center text-sm text-white/50">Chargement des données…</p>}>
        <LiveHome />
      </Suspense>
      <Finale />
    </>
  )
}

async function LiveHome() {
  await connection()
  const [stats, desk] = await Promise.all([loadPublicStats(), loadPaymentDesk()])
  return (
    <>
      <StatsBand stats={stats} />
      <SupportRail desk={desk} />
      <PodiumPreview leaders={stats.leaders.slice(0, 3)} ready={stats.ledgerReady} />
    </>
  )
}
