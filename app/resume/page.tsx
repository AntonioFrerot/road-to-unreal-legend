import type { Metadata } from "next"
import { Suspense } from "react"
import { connection } from "next/server"
import { donationGoals, currentDonationGoal } from "@/config/goals"
import { Container, CountUp } from "@/components/ui"
import { loadPublicStats } from "@/lib/stats"
import { formatEuro, formatInt } from "@/lib/text"

export const metadata: Metadata = {
  title: "Résumé",
  description: "Retours au lobby et prochain objectif de dons de Road to Unreal Legend.",
}

export default function ResumePage() {
  return (
    <article className="pt-28 pb-24">
      <Suspense fallback={<p className="px-5 text-center text-sm text-white/50">Chargement…</p>}>
        <ResumeFigures />
      </Suspense>
    </article>
  )
}

async function ResumeFigures() {
  await connection()
  const stats = await loadPublicStats()
  const raised = stats.donationsCents
  const progress = raised === null ? null : currentDonationGoal(raised)
  const percent = progress ? Math.round(progress.ratio * 100) : 0

  return (
    <Container className="grid gap-8">
      <section className="goal-stage rounded-[1.8rem] px-6 py-9 sm:px-10 sm:py-12">
        <p className="text-xs tracking-[0.22em] text-electric uppercase">
          {progress?.completed ? "Objectifs de dons" : "Prochain objectif"}
        </p>
        {progress ? (
          <>
            <h1 className="font-display mt-3 text-[clamp(3.4rem,8vw,6.2rem)] leading-[0.86] tracking-[0.03em]">
              {formatEuro(progress.goal.cents)}
            </h1>
            <p className="mt-3 max-w-2xl text-xl text-white/86">{progress.goal.reward}</p>
            <div className="mt-9">
              <div
                className="goal-bar"
                role="progressbar"
                aria-valuemin={progress.fromCents}
                aria-valuemax={progress.goal.cents}
                aria-valuenow={Math.min(raised ?? 0, progress.goal.cents)}
                aria-label={
                  progress.completed
                    ? "Tous les objectifs de dons sont atteints"
                    : `Progression vers ${formatEuro(progress.goal.cents)}`
                }
              >
                <div style={{ width: `${percent}%` }} />
              </div>
              <p className="mt-4 flex justify-between gap-4 text-base text-white/72">
                <span>{formatEuro(raised ?? 0)} confirmés</span>
                <span>
                  {progress.completed ? "Tous les objectifs sont atteints" : `${percent} % de l’objectif`}
                </span>
              </p>
            </div>
          </>
        ) : (
          <p className="mt-4 text-white/65">Données indisponibles</p>
        )}

        <ol className="mt-8 divide-y divide-white/10 border-t border-white/10">
          {donationGoals.map((goal, index) => {
            const reached = raised !== null && raised >= goal.cents
            const current = progress !== null && !progress.completed && progress.index === index
            return (
              <li key={goal.cents} className="flex items-start justify-between gap-4 py-4">
                <span className={`min-w-0 ${current ? "text-white" : "text-white/62"}`}>
                  <span className="font-display mr-3 text-xl text-electric">{formatEuro(goal.cents)}</span>
                  {goal.reward}
                </span>
                <span className="shrink-0 text-xs tracking-[0.16em] text-white/45 uppercase">
                  {reached ? "Atteint" : current ? "En cours" : "À venir"}
                </span>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="glass-line rounded-[1.6rem] px-6 py-8 sm:px-8">
        <p className="text-xs tracking-[0.22em] text-white/55 uppercase">Retours au lobby</p>
        <p className="font-display mt-3 text-7xl leading-none tracking-wide sm:text-8xl">
          {stats.lobbyReturns === null ? "—" : <CountUp value={stats.lobbyReturns} mode="int" />}
        </p>
        <p className="mt-3 text-sm text-white/55">
          {stats.lobbyReturns === null
            ? "Données indisponibles"
            : `${formatInt(stats.lobbyReturns)} retour${stats.lobbyReturns > 1 ? "s" : ""} enregistré${stats.lobbyReturns > 1 ? "s" : ""}`}
        </p>
      </section>
    </Container>
  )
}
