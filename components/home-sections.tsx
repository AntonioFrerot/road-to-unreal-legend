import type { ReactNode } from "react"
import Link from "next/link"
import { eventConfig } from "@/config/event"
import { DonateButton, TwitchChannels } from "@/components/actions"
import { DonateGate } from "@/components/donate-gate"
import { ControlMark, CrystalMark, InfinityMark } from "@/components/icons"
import { Container, CountUp, Reveal } from "@/components/ui"
import type { PaymentDesk } from "@/lib/payments"
import type { RankedDonor } from "@/lib/ranking"
import type { PublicStats } from "@/lib/stats"
import { Podium } from "@/components/podium"

const FEATURES = [
  {
    index: "01",
    title: "Live infini",
    text: "Le live continue jusqu’à ce que l’objectif soit atteint.",
    icon: InfinityMark,
  },
  {
    index: "02",
    title: "Objectif Unreal Legend",
    text: "Les deux joueurs doivent atteindre le rang.",
    icon: CrystalMark,
  },
  {
    index: "03",
    title: "Vous avez le contrôle",
    text: "Les spectateurs peuvent saboter notre progression grâce aux dons.",
    icon: ControlMark,
  },
]

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-28 pb-4 sm:pt-32">
      <Container className="flex flex-col items-center text-center">
        <p className="text-[0.78rem] font-semibold tracking-[0.34em] text-electric uppercase">
          À partir du {eventConfig.startDay}
          <span className="ml-3 text-white/70">{eventConfig.startYear}</span>
        </p>
        <h1 className="font-display mt-4 max-w-[14ch] text-[clamp(2.7rem,13vw,8rem)] leading-[0.82] tracking-[0.03em] [text-shadow:0_10px_40px_rgba(8,8,15,0.65)]">
          <span className="block">ROAD TO</span>
          <span className="text-aurora block">UNREAL LEGEND</span>
        </h1>
        <p className="mt-8 text-[clamp(1.45rem,2.5vw,2.15rem)] leading-tight tracking-[0.03em] text-white">
          Deux joueurs | Un seul objectif.
        </p>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-white/72 sm:text-xl">
          Le live ne s’arrête pas tant que les deux joueurs ne sont pas Unreal Legend.
        </p>
        <div className="mt-6 flex w-full flex-col items-center gap-3">
          <p className="max-w-3xl text-[clamp(1.25rem,2.2vw,1.7rem)] leading-snug font-medium text-white">
            Vous avez le pouvoir de nous saboter en faisant un don !
          </p>
          <span className="donate-arrows" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <svg viewBox="0 0 24 24">
              <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <DonateButton />
        </div>
        <div className="mt-8 w-full">
          <TwitchChannels />
        </div>
      </Container>
    </section>
  )
}

export function Concept() {
  return (
    <section id="concept" className="scroll-mt-28 pt-6 pb-4 md:pt-8 md:pb-6">
      <Container>
        <ol className="feature-board divide-y divide-white/10 rounded-[1.5rem]">
          {FEATURES.map((feature) => {
            const Icon = feature.icon
            return (
              <li key={feature.index} className="grid items-center gap-5 px-5 py-6 last:border-b-0 sm:px-8 md:grid-cols-[5rem_1fr_1.3fr]">
                <span className="font-display text-4xl text-white/30">{feature.index}</span>
                <div className="flex items-center gap-4 text-unreal">
                  <Icon />
                  <h3 className="font-display text-[clamp(1.7rem,7vw,2.25rem)] tracking-[0.04em] text-white uppercase md:text-4xl">
                    {feature.title}
                  </h3>
                </div>
                <p className="text-white/68">{feature.text}</p>
              </li>
            )
          })}
        </ol>
      </Container>
    </section>
  )
}

function Figure({
  label,
  value,
  hint,
}: {
  label: string
  value: ReactNode
  hint: string
}) {
  return (
    <div className="px-6 py-8 md:px-8">
      <p className="text-xs tracking-[0.2em] text-white/50 uppercase">{label}</p>
      <p className="font-display mt-4 text-[clamp(3.2rem,6vw,5.4rem)] leading-none tracking-wide text-white">
        {value}
      </p>
      <p className="mt-3 text-sm text-electric/90">{hint}</p>
    </div>
  )
}

export function StatsBand({
  stats,
  detailHref = "/statistiques",
}: {
  stats: PublicStats
  detailHref?: string | null
}) {
  return (
    <section id="statistiques" className="scroll-mt-28 pt-4 pb-8 md:pt-6 md:pb-12">
      <Container>
        <Reveal>
          {detailHref ? (
            <div className="mb-6 flex justify-end">
              <Link href={detailHref} className="text-sm text-white/60 hover:text-white">
                Voir le détail
              </Link>
            </div>
          ) : null}
          <div className="scoreboard grid overflow-hidden rounded-[1.6rem] border border-white/10 md:grid-cols-3 md:divide-x md:divide-white/10">
            <Figure
              label="Total des dons reçus"
              hint={stats.ledgerReady ? "Montants confirmés" : "Données indisponibles"}
              value={
                stats.donationsCents === null ? (
                  "—"
                ) : (
                  <CountUp value={stats.donationsCents} mode="euro" />
                )
              }
            />
            <Figure
              label="Nombre de retours au lobby"
              hint={stats.lobbyReturns === null ? "Données indisponibles" : "Saisie manuelle"}
              value={
                stats.lobbyReturns === null ? (
                  "—"
                ) : (
                  <CountUp value={stats.lobbyReturns} mode="int" />
                )
              }
            />
            <Figure
              label="Nombre de parties jouées"
              hint={stats.matchesPlayed === null ? "Données indisponibles" : "Saisie manuelle"}
              value={
                stats.matchesPlayed === null ? (
                  "—"
                ) : (
                  <CountUp value={stats.matchesPlayed} mode="int" />
                )
              }
            />
          </div>
        </Reveal>
      </Container>
    </section>
  )
}

const METHODS = [
  { id: "paypal", name: "PayPal", text: "Redirection vers la page de don." },
  { id: "carte", name: "Carte bancaire", text: "Paiement sécurisé via Stripe Checkout." },
  { id: "apple", name: "Apple Pay", text: "Proposé dans Stripe si l’appareil le permet." },
  { id: "google", name: "Google Pay", text: "Proposé dans Stripe si l’appareil le permet." },
  { id: "streamlabs", name: "Streamlabs", text: "Page de dons du live." },
  { id: "streamelements", name: "StreamElements", text: "Page de dons du live." },
  { id: "crypto", name: "Cryptomonnaies", text: "Adresse et réseau affichés avant le transfert." },
] as const

export function SupportRail({ desk }: { desk: PaymentDesk }) {
  const cryptoReady = desk.assets.some((asset) => asset.ready)
  const availability: Record<(typeof METHODS)[number]["id"], boolean> = {
    paypal: Boolean(desk.paypalUrl),
    carte: desk.stripeReady,
    apple: desk.stripeReady,
    google: desk.stripeReady,
    streamlabs: Boolean(desk.streamlabsUrl),
    streamelements: Boolean(desk.streamelementsUrl),
    crypto: cryptoReady,
  }

  return (
    <section id="dons" className="scroll-mt-28 py-24 md:py-32">
      <Container>
        <Reveal>
          <div className="grid items-start gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <h2 className="font-display text-[clamp(3rem,6vw,5.6rem)] leading-[0.86] tracking-[0.03em]">
                VOUS AVEZ LE POUVOIR DE TOUT CHANGER
              </h2>
              <p className="mt-5 max-w-md text-lg text-white/70">
                Faites un don et compliquez notre ascension vers Unreal Legend.
              </p>
              <DonateGate className="btn btn-primary mt-8" ariaLabel="Accéder aux dons">
                Accéder aux dons
              </DonateGate>
            </div>
            <ul className="glass-line divide-y divide-white/10 rounded-[1.5rem]">
              {METHODS.map((method) => {
                const ready = availability[method.id]
                return (
                  <li key={method.id} className="flex items-center justify-between gap-4 px-5 py-4">
                    <div>
                      <p className="font-medium">{method.name}</p>
                      <p className="text-sm text-white/55">{method.text}</p>
                    </div>
                    {ready ? (
                      <Link href={`/dons#${method.id}`} className="btn btn-quiet min-h-10 shrink-0 px-3">
                        Donner
                      </Link>
                    ) : (
                      <span className="shrink-0 text-xs tracking-[0.14em] text-white/40 uppercase">
                        Prochainement
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}

export function PodiumPreview({
  leaders,
  ready,
}: {
  leaders: RankedDonor[]
  ready: boolean
}) {
  return (
    <section className="py-12 md:py-20">
      <Container>
        <Reveal>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-5xl tracking-[0.04em] sm:text-6xl">
                LES PLUS GROS DONATEURS
              </h2>
            </div>
            <Link href="/classement" className="btn btn-glass">
              Voir le classement complet
            </Link>
          </div>
          <Podium leaders={leaders} ready={ready} />
        </Reveal>
      </Container>
    </section>
  )
}

export function Finale() {
  return (
    <section className="relative py-28 md:py-36">
      <Container>
        <Reveal className="flex flex-col items-center text-center">
          <h2 className="font-display max-w-5xl text-[clamp(3.4rem,8vw,7rem)] leading-[0.84] tracking-[0.03em] [text-shadow:0_0_42px_rgba(139,92,246,0.35)]">
            SERONS-NOUS À LA HAUTEUR ?
          </h2>
          <div className="mt-8 flex justify-center">
            <DonateButton />
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
