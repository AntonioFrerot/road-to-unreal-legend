import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { connection } from "next/server"
import { redirect } from "next/navigation"
import { Podium } from "@/components/podium"
import { Container, Kicker } from "@/components/ui"
import { paginateDonors } from "@/lib/ranking"
import { loadPublicStats } from "@/lib/stats"
import { formatEuro } from "@/lib/text"

export const metadata: Metadata = {
  title: "Classement",
  description: "Classement des donateurs confirmés de Road to Unreal Legend.",
}

export default function RankingPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  return (
    <article className="pt-28 pb-24">
      <Container>
        <Kicker index="Live">Donateurs</Kicker>
        <h1 className="font-display text-[clamp(3.4rem,8vw,6.6rem)] leading-[0.84] tracking-[0.03em]">
          CLASSEMENT
        </h1>
        <p className="mt-5 max-w-2xl text-white/68">
          Seuls les montants confirmés apparaissent. Un même donateur est regroupé lorsqu’il peut
          être identifié de façon fiable. Les anonymes restent séparés. Aucun nom civil, e-mail ou
          moyen de paiement n’est affiché.
        </p>
        <Suspense fallback={<p className="mt-12 text-sm text-white/50">Chargement du classement…</p>}>
          <Board searchParams={searchParams} />
        </Suspense>
      </Container>
    </article>
  )
}

function parsePage(raw: string | undefined) {
  if (raw === undefined) return 1
  if (!/^\d+$/.test(raw)) return null
  const value = Number(raw)
  if (!Number.isInteger(value) || value < 1 || value > 100000) return null
  return value
}

async function Board({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await connection()
  const params = await searchParams
  const requested = parsePage(params.page)
  if (requested === null) redirect("/classement")

  const stats = await loadPublicStats()
  if (!stats.ledgerReady) {
    return <p className="mt-12 text-white/70">Données indisponibles.</p>
  }

  const page = paginateDonors(stats.leaders, requested)
  if (params.page !== undefined && page.current !== requested) {
    redirect(page.current === 1 ? "/classement" : `/classement?page=${page.current}`)
  }

  return (
    <>
      <div className="mt-12">
        <Podium leaders={stats.leaders.slice(0, 3)} ready />
      </div>
      {stats.leaders.length === 0 ? (
        <p className="mt-10 text-white/65">Aucun don confirmé pour le moment.</p>
      ) : (
        <div id="tableau" className="mt-12 scroll-mt-28">
          <div className="glass-line overflow-hidden rounded-[1.4rem]">
            <div className="grid grid-cols-[4.2rem_minmax(0,1fr)_auto] gap-3 border-b border-white/10 px-4 py-3 text-[0.68rem] tracking-[0.16em] text-white/45 uppercase sm:px-6">
              <span>Position</span>
              <span>Pseudo</span>
              <span>Montant</span>
            </div>
            {page.donors.map((donor) => (
              <div
                key={donor.position}
                className="grid grid-cols-[4.2rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-white/8 px-4 py-4 last:border-b-0 sm:px-6"
              >
                <span className="font-display text-2xl text-white/55">{donor.position}</span>
                <span className="truncate" title={donor.name}>
                  {donor.name}
                </span>
                <span className="text-electric">{formatEuro(donor.amountCents)}</span>
              </div>
            ))}
          </div>
          {page.totalPages > 1 ? (
            <nav className="mt-6 flex items-center justify-between gap-3 text-sm" aria-label="Pagination du classement">
              {page.current > 1 ? (
                <Link
                  href={page.current === 2 ? "/classement#tableau" : `/classement?page=${page.current - 1}#tableau`}
                  className="btn btn-quiet min-h-10"
                >
                  Précédent
                </Link>
              ) : (
                <span />
              )}
              <p className="text-white/55">
                Page {page.current} sur {page.totalPages}
              </p>
              {page.current < page.totalPages ? (
                <Link href={`/classement?page=${page.current + 1}#tableau`} className="btn btn-quiet min-h-10">
                  Suivant
                </Link>
              ) : (
                <span />
              )}
            </nav>
          ) : null}
        </div>
      )}
    </>
  )
}
