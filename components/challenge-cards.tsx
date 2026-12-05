"use client"

import { useRef, type PointerEvent } from "react"
import { Check, Plus, Trash2 } from "lucide-react"
import { useAccount } from "@/components/account-provider"
import { challengeChoosesPlayer, challengeStandsAlone, challenges } from "@/config/challenges"
import { JetonAmount } from "@/components/jeton-amount"
import { cardJetons, formatJetons } from "@/lib/text"

const PLAYER_PHOTOS = {
  antonio: "/channels/antoniofrerot.png",
  andrew: "/channels/andrewfrerot.png",
} as const

const SHINE: Record<number, number> = {
  99: 0.18,
  199: 0.34,
  299: 0.5,
  399: 0.66,
  499: 0.82,
  999: 1,
}

type Challenge = (typeof challenges)[number]

function Motif({ look }: { look: Challenge["look"] }) {
  if (look === "shield") {
    return <img className="challenge-motif challenge-motif-xl" src="/icons/arme-seule.png" alt="" aria-hidden="true" />
  }
  if (look === "legend") {
    return <img className="challenge-motif challenge-motif-xl" src="/icons/legendaires.png" alt="" aria-hidden="true" />
  }
  if (look === "chair") {
    return <img className="challenge-motif challenge-motif-xl" src="/icons/sans-chaise.png" alt="" aria-hidden="true" />
  }
  if (look === "asia") {
    return <img className="challenge-motif challenge-motif-xl" src="/icons/asie.png" alt="" aria-hidden="true" />
  }
  if (look === "fps") {
    return <img className="challenge-motif challenge-motif-xl" src="/icons/30fps.png" alt="" aria-hidden="true" />
  }
  if (look === "build") {
    return <img className="challenge-motif challenge-motif-xl" src="/icons/sans-construction.png" alt="" aria-hidden="true" />
  }
  if (look === "pick") {
    return <img className="challenge-motif challenge-motif-xl" src="/icons/pioche.png" alt="" aria-hidden="true" />
  }
  if (look === "blind") {
    return <img className="challenge-motif challenge-motif-xl" src="/icons/yeux-bandes.png" alt="" aria-hidden="true" />
  }

  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  }
  const shape = {
    asia: null,
    chair: null,
    blind: null,
    fps: null,
    legend: null,
    shield: null,
    pick: null,
    build: null,
    together: (
      <>
        <circle {...common} cx="8" cy="8.5" r="2" />
        <circle {...common} cx="16" cy="8.5" r="2" />
        <path {...common} d="M4.2 18.5c.4-2.8 2-4 3.8-4s3.4 1.2 3.8 4M12.2 18.5c.4-2.8 2-4 3.8-4s3.4 1.2 3.8 4" />
      </>
    ),
    lobby: (
      <>
        <path {...common} d="M9 20V5.5h7.2A1.8 1.8 0 0 1 18 7.3V20" />
        <path {...common} d="M3.2 12.2h4.2M5.2 10.2 3.2 12.2l2 2" />
        <circle cx="14.2" cy="12.2" r="0.8" fill="currentColor" />
      </>
    ),
  }[look]

  return (
    <svg className="challenge-motif" viewBox="0 0 24 24" aria-hidden="true">
      {shape}
    </svg>
  )
}

function ChallengeCard({
  challenge,
  size,
}: {
  challenge: Challenge
  size: "gallery" | "center" | "rare"
}) {
  const { openPurchase } = useAccount()
  const card = useRef<HTMLButtonElement>(null)

  function tilt(event: PointerEvent<HTMLButtonElement>) {
    const node = card.current
    if (!node) return
    const box = node.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width
    const y = (event.clientY - box.top) / box.height
    const force = size === "gallery" ? 16 : 20
    node.style.setProperty("--lift", "-14px")
    node.style.setProperty("--rx", `${(0.5 - y) * force}deg`)
    node.style.setProperty("--ry", `${(x - 0.5) * force}deg`)
    node.style.setProperty("--sx", `${(0.5 - x) * 22}px`)
    node.style.setProperty("--sy", `${(y - 0.2) * 10}px`)
    node.style.setProperty("--gx", `${Math.round(x * 100)}%`)
    node.style.setProperty("--gy", `${Math.round(y * 100)}%`)
  }

  function rest() {
    const node = card.current
    if (!node) return
    node.style.setProperty("--lift", "0px")
    node.style.setProperty("--rx", "0deg")
    node.style.setProperty("--ry", "0deg")
    node.style.setProperty("--sx", "0px")
    node.style.setProperty("--sy", "8px")
  }

  return (
    <button
      ref={card}
      type="button"
      className={`challenge challenge-${size}`}
      style={{ ["--shine" as string]: SHINE[challenge.cents] }}
      aria-label={`${formatJetons(cardJetons(challenge.cents))}. ${challenge.title}`}
      onClick={() => openPurchase({ title: challenge.title, cents: challenge.cents })}
      onPointerMove={tilt}
      onPointerLeave={rest}
    >
      <span className="challenge-ground" aria-hidden="true" />
      <span className="challenge-body">
        <span className={`challenge-plate challenge-${challenge.look}`}>
          <span className="challenge-buy">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3.5 5h2.1l1.9 10.2h10.8l1.9-7.2H8" />
              <circle cx="10" cy="19.2" r="1.25" />
              <circle cx="17.2" cy="19.2" r="1.25" />
            </svg>
            Acheter
          </span>
          <Motif look={challenge.look} />
          <span className="challenge-foil" aria-hidden="true" />
          <span className="challenge-glare" aria-hidden="true" />
          <span className="challenge-price">
            <JetonAmount count={cardJetons(challenge.cents)} />
          </span>
          <span className="challenge-title">{challenge.title}</span>
        </span>
      </span>
    </button>
  )
}

export function ChallengeSelect({
  title,
  added,
  focused,
  players,
  onChoose,
  onAdd,
  onRemove,
}: {
  title: string
  added: boolean
  focused: boolean
  players?: Array<"antonio" | "andrew">
  onChoose: () => void
  onAdd: () => void
  onRemove: () => void
}) {
  const challenge = challenges.find((item) => item.title === title)
  if (!challenge) return null
  const shownPlayers = added && challengeChoosesPlayer(title) ? [...new Set(players ?? [])].filter((id) => id in PLAYER_PHOTOS) : []
  return (
    <div className={`fusion-card${added ? " is-selected" : ""}${focused ? " is-focused" : ""}`}>
      <button type="button" className="fusion-face" aria-pressed={focused} onClick={onChoose}>
        <span className="challenge fusion-stage" style={{ ["--shine" as string]: SHINE[challenge.cents] }}>
          <span className="challenge-body">
            <span className={`challenge-plate challenge-${challenge.look}`}>
              <Motif look={challenge.look} />
              <span className="challenge-foil" />
              <span className="challenge-price">
                <JetonAmount count={cardJetons(challenge.cents)} />
              </span>
              <span className="challenge-title">{challenge.title}</span>
            </span>
          </span>
        </span>
        {added ? (
          <span className="fusion-check" aria-hidden="true">
            <Check strokeWidth={3} />
          </span>
        ) : null}
        {shownPlayers.length > 0 ? (
          <span className="fusion-card-players" aria-hidden="true">
            {shownPlayers.map((id) => (
              <img key={id} src={PLAYER_PHOTOS[id]} alt="" className="fusion-card-player" />
            ))}
          </span>
        ) : null}
      </button>
      {added && challengeStandsAlone(title) ? null : (
        <button type="button" className={added ? "fusion-action is-remove" : "fusion-action is-add"} onClick={added ? onRemove : onAdd}>
          {added ? <Trash2 aria-hidden="true" /> : <Plus aria-hidden="true" />}
          {added ? "Supprimer" : "Ajouter"}
        </button>
      )}
    </div>
  )
}

export function ChallengeMini({
  title,
  cents,
  players,
}: {
  title: string
  cents: number
  players?: Array<"antonio" | "andrew">
}) {
  const challenge = challenges.find((item) => item.title === title)
  const look = challenge?.look ?? "chair"
  const shownPlayers = challengeChoosesPlayer(title) ? [...new Set(players ?? [])].filter((id) => id in PLAYER_PHOTOS) : []
  return (
    <div className="challenge event-card" style={{ ["--shine" as string]: SHINE[challenge?.cents ?? 0] ?? 0.4 }} aria-hidden="true">
      <span className="challenge-body">
        <span className={`challenge-plate challenge-${look}`}>
          {shownPlayers.length > 0 ? (
            <span className="event-card-players">
              {shownPlayers.map((id) => (
                <img key={id} src={PLAYER_PHOTOS[id]} alt="" className="event-card-player" />
              ))}
            </span>
          ) : null}
          <Motif look={look} />
          <span className="challenge-foil" />
          <span className="challenge-price">
            <JetonAmount count={cents} />
          </span>
          <span className="challenge-title">{title}</span>
        </span>
      </span>
    </div>
  )
}

export function ChallengeGallery() {
  const gallery = challenges
    .filter((challenge) => challenge.place === "gallery")
    .sort((left, right) => left.cents - right.cents)
  const center = challenges.find((challenge) => challenge.place === "center")!
  const rare = challenges.find((challenge) => challenge.place === "rare")!

  return (
    <div className="museum">
      <style>{`
        .museum-grid .challenge-title {
          display: grid !important;
          align-content: center !important;
          min-height: calc(1.35em * 2) !important;
        }
        @media (max-width: 767px) {
          .museum-grid {
            column-gap: 0.65rem !important;
            row-gap: 0.65rem !important;
          }
          .museum-grid .challenge {
            padding-bottom: calc(0.65rem - 10px) !important;
          }
          .museum-featured .challenge {
            padding-bottom: 1.15rem !important;
          }
          .museum .challenge-price {
            transform: translateY(5px) !important;
          }
          .museum-grid .challenge-plate {
            min-height: 8.5rem !important;
            padding-left: 0.4rem !important;
            padding-right: 0.4rem !important;
          }
          .museum-featured {
            margin-top: 15px !important;
          }
          .museum-grid .challenge-title {
            max-width: none !important;
          }
        }
        @media (max-width: 389px) {
          .museum-grid .challenge-title {
            font-size: 0.66rem !important;
          }
        }
        @media (max-width: 340px) {
          .museum-grid .challenge-title {
            font-size: 0.62rem !important;
          }
        }
        .museum-featured .challenge-title {
          display: block !important;
          align-content: normal !important;
          min-height: 0 !important;
        }
      `}</style>
      <div className="museum-grid">
        {gallery.map((challenge) => (
          <ChallengeCard key={challenge.title} challenge={challenge} size="gallery" />
        ))}
      </div>
      <div className="museum-featured">
        <ChallengeCard challenge={center} size="center" />
        <ChallengeCard challenge={rare} size="rare" />
      </div>
    </div>
  )
}
