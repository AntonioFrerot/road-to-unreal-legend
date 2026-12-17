import type { ReactNode } from "react"
import Link from "next/link"
import { DonateButton, TwitchChannels } from "@/components/actions"
import { Container, CountUp, Reveal } from "@/components/ui"
import type { RankedDonor } from "@/lib/ranking"
import type { PublicStats } from "@/lib/stats"
import { Podium } from "@/components/podium"

export function Hero() {
  return (
    <section className="hero-home relative overflow-hidden pt-28 pb-4 sm:pt-32">
      <Container className="flex flex-col items-center text-center">
        <h1 className="font-display max-w-[14ch] text-[clamp(2.7rem,13vw,8rem)] leading-[0.82] tracking-[0.03em] [text-shadow:0_10px_40px_rgba(8,8,15,0.65)]">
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
            Tu as le pouvoir de tout changer!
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
        <style>{`
          .channel-face { display: contents !important; }
          .channel-tile { display: none !important; }
          @media (max-width: 720px) {
            .channel-pair {
              gap: 0.7rem !important;
            }
            .channel-face {
              display: none !important;
            }
            .channel-card {
              display: flex !important;
              align-items: stretch !important;
              justify-content: center !important;
              min-height: 0 !important;
              padding: 0 !important;
              overflow: hidden !important;
              border-radius: 1.35rem !important;
              text-align: center !important;
            }
            .channel-card::before,
            .channel-card::after {
              display: none !important;
            }
            .channel-tile {
              display: flex !important;
              flex-direction: column !important;
              align-items: center !important;
              justify-content: center !important;
              gap: 0.55rem !important;
              width: 100% !important;
              padding: 1rem 0.45rem 0.85rem !important;
            }
            .channel-tile-avatar {
              width: 4rem !important;
              height: 4rem !important;
              border-radius: 999px !important;
              object-fit: cover !important;
              box-shadow: 0 0 0 3px rgba(8, 8, 15, 0.9), 0 0 0 5px rgba(56, 189, 248, 0.85) !important;
            }
            .channel-tile-discord {
              display: grid !important;
              place-items: center !important;
              color: #fff !important;
              background: linear-gradient(160deg, #7289da, #5865f2 55%, #3c45a5) !important;
              box-shadow: 0 0 0 3px rgba(8, 8, 15, 0.9), 0 0 0 5px rgba(88, 101, 242, 0.95) !important;
            }
            .channel-tile-discord svg {
              width: 2.15rem !important;
              height: 2.15rem !important;
            }
            .channel-tile-name {
              font-family: var(--font-display) !important;
              font-size: 1.05rem !important;
              line-height: 1 !important;
              letter-spacing: 0.01em !important;
              color: #fff !important;
            }
            .channel-tile-chip {
              display: inline-flex !important;
              align-items: center !important;
              gap: 0.45rem !important;
              font-size: 0.62rem !important;
              font-weight: 650 !important;
              letter-spacing: 0.14em !important;
              text-transform: uppercase !important;
              line-height: 1 !important;
            }
            .channel-tile-chip svg {
              width: 0.8rem !important;
              height: 0.8rem !important;
            }
            .channel-tile-chip-twitch {
              color: #7dd3fc !important;
            }
            .channel-tile-chip-discord {
              color: #a5b4fc !important;
            }
            .channel-tile-label {
              margin-left: 0.2rem !important;
            }
            .infinity-poster {
              margin-top: 1rem !important;
            }
            .hero-home {
              padding-bottom: 0 !important;
            }
            #concept {
              padding-top: 0 !important;
            }
            .infinity-scene {
              aspect-ratio: 2.28 / 1 !important;
              object-position: center 17% !important;
            }
            .infinity-logo {
              top: 0 !important;
              width: min(34%, 6.6rem) !important;
            }
            .infinity-caption {
              top: 66% !important;
            }
            .infinity-caption-title {
              font-size: 2.05rem !important;
            }
          }
        `}</style>
        <figure className="infinity-poster" style={{ overflow: "hidden", borderRadius: "1.5rem" }}>
          <img
            src="/infinity-scene.jpg"
            alt="Symbole infini au-dessus d’un paysage"
            className="infinity-scene"
            style={{ display: "block", objectFit: "cover", transform: "scale(1.04)", filter: "blur(2px)" }}
          />
          <img
            src="/infinite-logo.png"
            alt="Fortnite Infinité"
            className="infinity-logo"
            style={{ position: "absolute", left: "50%", zIndex: 1, height: "auto", transform: "translateX(-50%)" }}
          />
          <p className="infinity-caption">
            <span className="infinity-caption-title">Un live infini</span>
            <span className="infinity-caption-line">tant que cet objectif quasiment impossible n’est pas accompli.</span>
          </p>
        </figure>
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

export function PodiumPreview({
  leaders,
  ready,
}: {
  leaders: RankedDonor[]
  ready: boolean
}) {
  return (
    <section className="pt-10 pb-8 md:pt-14 md:pb-12">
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
    <section className="relative pt-14 pb-10 md:pt-20 md:pb-14">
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
