"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Menu, Plus, UserRound, X } from "lucide-react"
import { useAccount } from "@/components/account-provider"
import { JetonAmount } from "@/components/jeton-amount"

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/dons", label: "Voir les cartes" },
  { href: "/resume", label: "Résumé" },
]

export function SiteHeader() {
  const pathname = usePathname()
  const { openRecharge, openAuth, account } = useAccount()
  const [openPath, setOpenPath] = useState<string | null>(null)
  const open = openPath === pathname
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenPath(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <>
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition ${
        open
          ? "border-white/10 bg-[#08080f]"
          : scrolled
            ? "border-white/10 bg-[#08080f]/80 backdrop-blur-xl"
            : "border-transparent bg-gradient-to-b from-[#08080f]/80 to-transparent"
      }`}
    >
      <div className="header-bar mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-3 px-5 sm:h-[4.5rem] sm:px-8">
        <Link href="/" className="header-logo flex min-w-0 items-center" aria-label="Accueil Road to Unreal Legend">
          <span className="min-w-0 leading-none">
            <span className="header-kicker block text-[0.58rem] tracking-[0.32em] text-electric">ROAD TO</span>
            <span className="header-word font-display block truncate text-[1.35rem] tracking-[0.06em]">UNREAL LEGEND</span>
          </span>
        </Link>

        <nav className="header-nav hidden items-center gap-7 lg:flex" aria-label="Navigation principale">
          {NAV.map((item) => {
            const active = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[0.78rem] tracking-[0.16em] uppercase transition ${
                  active ? "text-white" : "text-white/62 hover:text-white"
                }`}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="header-session flex items-center gap-2">
          <p className="header-balance">
            Solde :
            <strong>
              <JetonAmount count={account?.balanceCents ?? 0} />
            </strong>
          </p>
          <button type="button" className="header-recharge" onClick={openRecharge}>
            <Plus />
            Recharger
          </button>
          {account ? (
            <Link href="/profil" className="header-profile header-profile-bar">
              {account.hasAvatar ? <img src={`/api/avatars/${account.id}?v=${encodeURIComponent(account.avatarUpdatedAt ?? "")}`} alt="" /> : <UserRound />}
              Profil
            </Link>
          ) : (
            <button type="button" className="header-profile header-profile-bar" onClick={() => openAuth()}>
              <UserRound />
              Profil
            </button>
          )}
        </div>
        <div className="header-end">
          <button
            type="button"
            className="header-menu btn btn-quiet min-h-10 px-3 lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            onClick={() => setOpenPath(open ? null : pathname)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            <span className="sr-only">{open ? "Fermer le menu" : "Ouvrir le menu"}</span>
          </button>
        </div>
      </div>

    </header>
      {open ? (
        <div id="menu-mobile" className="fixed inset-0 z-30 bg-[#08080f] lg:hidden">
          <div className="menu-mobile-profile">
            {account ? (
              <Link href="/profil" className="header-profile" onClick={() => setOpenPath(null)}>
                {account.hasAvatar ? <img src={`/api/avatars/${account.id}?v=${encodeURIComponent(account.avatarUpdatedAt ?? "")}`} alt="" /> : <UserRound />}
                Profil
              </Link>
            ) : (
              <button type="button" className="header-profile" onClick={() => { setOpenPath(null); openAuth() }}>
                <UserRound />
                Profil
              </button>
            )}
          </div>
          <nav className="flex h-full flex-col px-5 pt-36" aria-label="Navigation mobile">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="font-display border-b border-white/10 py-3 text-4xl tracking-wide"
                aria-current={pathname === item.href ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </>
  )
}
