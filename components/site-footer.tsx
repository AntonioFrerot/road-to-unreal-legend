import Link from "next/link"
import { AdminEntry } from "@/components/admin-entry"
import { DiscordGlyph, TwitchGlyph } from "@/components/icons"
import { antonioTwitchUrl, discordInviteUrl } from "@/config/links"

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/dons", label: "Voir les cartes" },
  { href: "/resume", label: "Résumé" },
]

const LEGAL = [
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/confidentialite", label: "Politique de confidentialité" },
  { href: "/conditions", label: "Conditions relatives aux contributions" },
]

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-white/10">
      <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-3xl tracking-[0.08em]">ROAD TO UNREAL LEGEND</p>
          <p className="mt-4 max-w-sm text-sm leading-6 text-white/62">
            Événement communautaire.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <a
              href={antonioTwitchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-white/75 hover:text-white"
            >
              <TwitchGlyph />
              <span>Twitch</span>
            </a>
            <a
              href={discordInviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-white/75 hover:text-white"
            >
              <DiscordGlyph />
              <span>Discord</span>
            </a>
          </div>
        </div>
        <div>
          <p className="text-xs tracking-[0.22em] text-electric uppercase">Navigation</p>
          <ul className="mt-4 space-y-2">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-sm text-white/72 hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs tracking-[0.22em] text-electric uppercase">Informations</p>
          <ul className="mt-4 space-y-2">
            {LEGAL.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-sm text-white/72 hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/8 px-5 py-5 text-center text-xs text-white/40 sm:px-8">
        © 2026 Road to Unreal Legend
      </div>
      <AdminEntry />
    </footer>
  )
}
