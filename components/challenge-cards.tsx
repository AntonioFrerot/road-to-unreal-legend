"use client"

import { useRef, type PointerEvent } from "react"
import { challenges } from "@/config/challenges"
import { formatEuro } from "@/lib/text"

const PAY_URL = "https://starea.app/antonio"

const SHINE: Record<number, number> = {
  99: 0.16,
  199: 0.24,
  299: 0.32,
  399: 0.4,
  499: 0.55,
  599: 0.64,
  699: 0.72,
  799: 0.82,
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
    fps: (
      <>
        <rect {...common} x="4" y="6" width="16" height="12" rx="1.6" />
        <path {...common} d="M4 10h16M9 6v12M15 6v12" />
      </>
    ),
    legend: <path {...common} d="M12 3.2 17.2 10 12 20.8 6.8 10 12 3.2z" />,
    shield: <path {...common} d="M12 3.2 18.5 6v5.6c0 4.2-2.8 6.6-6.5 8.6-3.7-2-6.5-4.4-6.5-8.6V6L12 3.2z" />,
    pick: <path {...common} d="M5 8.5 13.5 5l2.2 3.2-4.2 1.6L5 8.5zM10.2 10.4 17.8 20" />,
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

function ChallengeCard({ challenge, size }: { challenge: Challenge; size: "gallery" | "center" | "rare" }) {
  const card = useRef<HTMLAnchorElement>(null)

  function tilt(event: PointerEvent<HTMLAnchorElement>) {
    const node = card.current
    if (!node) return
    const box = node.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width
    const y = (event.clientY - box.top) / box.height
    const force = size === "gallery" ? 14 : 18
    node.style.setProperty("--lift", "-12px")
    node.style.setProperty("--rx", `${(0.5 - y) * force}deg`)
    node.style.setProperty("--ry", `${(x - 0.5) * force}deg`)
    node.style.setProperty("--gx", `${Math.round(x * 100)}%`)
    node.style.setProperty("--gy", `${Math.round(y * 100)}%`)
  }

  function rest() {
    const node = card.current
    if (!node) return
    node.style.setProperty("--lift", "0px")
    node.style.setProperty("--rx", "0deg")
    node.style.setProperty("--ry", "0deg")
  }

  return (
    <a
      ref={card}
      href={PAY_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`challenge challenge-${size}`}
      style={{ ["--shine" as string]: SHINE[challenge.cents] }}
      aria-label={`${formatEuro(challenge.cents)}. ${challenge.title}`}
      onPointerMove={tilt}
      onPointerLeave={rest}
    >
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
          <span className="challenge-price">{formatEuro(challenge.cents)}</span>
          <span className="challenge-title">{challenge.title}</span>
        </span>
      </span>
    </a>
  )
}

export function ChallengeGallery() {
  return (
    <div className="museum">
      <div className="museum-grid">
        {challenges
          .filter((challenge) => challenge.place === "gallery")
          .map((challenge) => (
            <ChallengeCard key={challenge.title} challenge={challenge} size="gallery" />
          ))}
      </div>
      <div className="museum-pedestal">
        <ChallengeCard challenge={challenges.find((challenge) => challenge.place === "center")!} size="center" />
      </div>
      <div className="museum-pedestal museum-pedestal-rare">
        <ChallengeCard challenge={challenges.find((challenge) => challenge.place === "rare")!} size="rare" />
      </div>
    </div>
  )
}
