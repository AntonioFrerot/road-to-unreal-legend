import { useId } from "react"
import { twitchChannels } from "@/config/links"
import { DonateGate } from "@/components/donate-gate"
import { DonateWord } from "@/components/donate-word"
import { TwitchGlyph } from "@/components/icons"

export function DonateButton() {
  const glowId = useId().replace(/:/g, "")

  return (
    <DonateGate className="btn btn-donate" ariaLabel="Faire un don">
      <svg className="btn-donate-led" viewBox="0 0 200 52" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={glowId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b794f6" />
            <stop offset="52%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#5b21b6" />
          </linearGradient>
        </defs>
        <polygon
          points="16,2.2 184,2.2 197.6,26 184,49.8 16,49.8 2.4,26"
          fill={`url(#${glowId})`}
          stroke="#ffffff"
          strokeWidth="1.15"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="btn-donate-sheen" aria-hidden="true" />
      <DonateWord />
    </DonateGate>
  )
}

export function TwitchChannels() {
  return (
    <div className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-3 sm:gap-4">
      {twitchChannels.map((channel, index) => (
        <a
          key={channel.id}
          href={channel.url}
          target="_blank"
          rel="noopener noreferrer"
          className={index === 1 ? "channel-card channel-card-mirror" : "channel-card"}
        >
          <img src={`/channels/${channel.id}.png`} alt="" className="channel-avatar" />
          <span className="flex items-center gap-2 text-electric">
            <TwitchGlyph className="h-4 w-4" />
            <span className="text-[0.68rem] tracking-[0.2em] uppercase">Twitch</span>
          </span>
          <span className="font-display text-[clamp(1.05rem,2.2vw,1.55rem)] leading-none tracking-[0.03em]">
            {channel.name}
          </span>
        </a>
      ))}
    </div>
  )
}
