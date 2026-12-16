import Link from "next/link"
import { useId } from "react"
import { discordInviteUrl, twitchChannels } from "@/config/links"
import { DiscordGlyph, TwitchGlyph } from "@/components/icons"

export function DonateButton() {
  const glowId = useId().replace(/:/g, "")

  return (
    <Link href="/dons" className="btn btn-donate" aria-label="Voir les cartes">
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
      <span>Voir les cartes</span>
    </Link>
  )
}

export function TwitchChannels() {
  return (
    <div className="channel-pair mx-auto grid w-full max-w-3xl grid-cols-2 gap-2 sm:gap-4">
      {twitchChannels.map((channel) => (
        <a
          key={channel.id}
          href={channel.url}
          target="_blank"
          rel="noopener noreferrer"
          className="channel-card w-full"
        >
          <span className="channel-face">
            <img src={`/channels/${channel.id}.png`} alt="" className="channel-avatar" />
            <span className="channel-copy">
              <span className="channel-brand flex items-center gap-2 text-electric">
                <TwitchGlyph className="h-4 w-4" />
                <span className="text-[0.68rem] tracking-[0.2em] uppercase">Twitch</span>
              </span>
              <span className="font-display text-[clamp(1.05rem,2.2vw,1.55rem)] leading-none tracking-[0.03em]">
                {channel.name}
              </span>
            </span>
          </span>
          <span className="channel-tile">
            <img src={`/channels/${channel.id}.png`} alt="" className="channel-tile-avatar" />
            <span className="channel-tile-name">{channel.name}</span>
            <span className="channel-tile-chip channel-tile-chip-twitch">
              <TwitchGlyph />
              Twitch
            </span>
          </span>
        </a>
      ))}
      <a
        href={discordInviteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="channel-card channel-card-discord channel-card-mirror w-full"
      >
        <span className="channel-face">
          <span className="channel-avatar channel-discord-mark" aria-hidden="true">
            <DiscordGlyph className="channel-discord-glyph" />
          </span>
          <span className="channel-copy">
            <span className="channel-brand flex items-center gap-2 text-[#a5b4fc]">
              <DiscordGlyph className="h-4 w-4" />
              <span className="text-[0.68rem] tracking-[0.2em] uppercase">Discord</span>
            </span>
            <span className="discord-title font-display leading-none tracking-[0.03em]">
              Rejoins le serveur<span className="discord-line"><span className="discord-space"> </span>Discord</span>
            </span>
          </span>
        </span>
        <span className="channel-tile">
          <span className="channel-tile-avatar channel-tile-discord" aria-hidden="true">
            <DiscordGlyph />
          </span>
          <span className="channel-tile-name">Rejoins-nous</span>
          <span className="channel-tile-chip channel-tile-chip-discord">
            <DiscordGlyph />
            Discord
          </span>
        </span>
      </a>
    </div>
  )
}
