"use client"

import { useRef, type PointerEvent } from "react"
import { Check, Plus, Trash2 } from "lucide-react"
import { useAccount } from "@/components/account-provider"
import { challenges } from "@/config/challenges"
import { JetonAmount } from "@/components/jeton-amount"
import { cardJetons, formatJetons } from "@/lib/text"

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
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  }
  const shape = {
    asia: (
      <>
        <circle {...common} cx="12" cy="12" r="7" />
        <path {...common} d="M12 5v14M5.5 12h13M7.2 8.6c1.6 1 2.8 1 4.8 0s3.2-1 4.8 0M7.2 15.4c1.6-1 2.8-1 4.8 0s3.2 1 4.8 0" />
      </>
    ),
    chair: <path {...common} d="M8 11V5.2h8V11M6 11h12v2.2H6zM8.2 13.2V19M15.8 13.2V19" />,
    blind: (
      <>
        <path {...common} d="M3.5 12h17" />
        <circle {...common} cx="12" cy="12" r="3.2" />
      </>
    ),
    fps: <rect {...common} x="4" y="6" width="16" height="12" rx="1.6" />,
    legend: <path {...common} d="M12 3.2 17.2 10 12 20.8 6.8 10 12 3.2z" />,
    shield: <path {...common} d="M12 3.2 18.5 6v5.6c0 4.2-2.8 6.6-6.5 8.6-3.7-2-6.5-4.4-6.5-8.6V6L12 3.2z" />,
    pick: <path {...common} d="M5 8.5 13.5 5l2.2 3.2-4.2 1.6L5 8.5zM10.2 10.4 17.8 20" />,
    build: (
      <>
        <path {...common} d="M4.5 8h15M4.5 12.5h15M4.5 17h15" />
        <path {...common} d="M7.2 19.4 16.8 4.6" />
      </>
    ),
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
  onChoose,
  onAdd,
  onRemove,
}: {
  title: string
  added: boolean
  focused: boolean
  onChoose: () => void
  onAdd: () => void
  onRemove: () => void
}) {
  const challenge = challenges.find((item) => item.title === title)
  if (!challenge) return null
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
      </button>
      <button type="button" className={added ? "fusion-action is-remove" : "fusion-action is-add"} onClick={added ? onRemove : onAdd}>
        {added ? <Trash2 aria-hidden="true" /> : <Plus aria-hidden="true" />}
        {added ? "Supprimer" : "Ajouter"}
      </button>
    </div>
  )
}

export function ChallengeMini({ title, cents }: { title: string; cents: number }) {
  const challenge = challenges.find((item) => item.title === title)
  const look = challenge?.look ?? "chair"
  return (
    <div className="challenge event-card" style={{ ["--shine" as string]: SHINE[challenge?.cents ?? 0] ?? 0.4 }} aria-hidden="true">
      <span className="challenge-body">
        <span className={`challenge-plate challenge-${look}`}>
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
