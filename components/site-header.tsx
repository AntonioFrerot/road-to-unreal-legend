"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { History, Menu, Plus, UserRound, X } from "lucide-react"
import { useAccount } from "@/components/account-provider"
import { ChallengeMini } from "@/components/challenge-cards"
import { useDialogScrollLock } from "@/components/dialog-scroll-lock"
import { JetonAmount } from "@/components/jeton-amount"

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/dons", label: "Voir les cartes" },
  { href: "/resume", label: "Résumé" },
]

export function SiteHeader() {
  const pathname = usePathname()
  const { openRecharge, openAuth, account } = useAccount()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyBusy, setHistoryBusy] = useState(false)
  const [historyError, setHistoryError] = useState("")
  const [historyExpanded, setHistoryExpanded] = useState(false)
  const historyScrollRef = useRef<HTMLDivElement>(null)
  const [historyNeedsMore, setHistoryNeedsMore] = useState(false)
  const [history, setHistory] = useState<{
    pseudo: string
    recharges: Array<{ id: string; amountCents: number; createdAt: string }>
    purchases: Array<{ id: string; title: string; titles?: string[]; cents: number; createdAt: string; players?: Array<"antonio" | "andrew"> }>
  } | null>(null)
  useDialogScrollLock(menuOpen || historyOpen)

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = menuOpen || historyOpen ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [historyOpen, menuOpen])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [menuOpen])

  useEffect(() => {
    if (!historyOpen || historyBusy || historyError || !history || historyExpanded) {
      setHistoryNeedsMore(false)
      return
    }
    const node = historyScrollRef.current
    if (!node) return
    const measure = () => setHistoryNeedsMore(node.scrollHeight > node.clientHeight + 4)
    measure()
    const frame = window.requestAnimationFrame(measure)
    window.addEventListener("resize", measure)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener("resize", measure)
    }
  }, [history, historyBusy, historyError, historyExpanded, historyOpen])

  async function openHistory() {
    if (!account) {
      openAuth()
      return
    }
    setHistoryBusy(true)
    setHistoryError("")
    setHistoryExpanded(false)
    setHistoryOpen(true)
    try {
      const response = await fetch("/api/history", { cache: "no-store" })
      const payload = (await response.json()) as {
        error?: string
        history?: {
          pseudo: string
          recharges: Array<{ id: string; amountCents: number; createdAt: string }>
          purchases: Array<{ id: string; title: string; titles?: string[]; cents: number; createdAt: string; players?: Array<"antonio" | "andrew"> }>
        }
      }
      if (!response.ok || !payload.history) {
        setHistoryError(payload.error || "Impossible de charger l’historique.")
        return
      }
      setHistory(payload.history)
    } catch {
      setHistoryError("Impossible de charger l’historique.")
    } finally {
      setHistoryBusy(false)
    }
  }

  function closeHistory() {
    setHistoryOpen(false)
    setHistoryError("")
    setHistoryExpanded(false)
  }

  function when(value: string) {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value))
  }

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 border-b transition ${
          menuOpen
            ? "border-white/10 bg-[#08080f]"
            : scrolled
              ? "border-white/10 bg-[#08080f]/80 backdrop-blur-xl"
              : "border-transparent bg-gradient-to-b from-[#08080f]/80 to-transparent"
        }`}
      >
        <div className="header-bar mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-3 px-5 sm:h-[4.5rem] sm:px-8">
          <Link href="/" className="header-logo flex min-w-0 items-center" aria-label="Accueil Road to Unreal Legend" onClick={() => setMenuOpen(false)}>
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
              <Link href="/profil" className="header-profile header-profile-bar" title={account.pseudo} onClick={() => setMenuOpen(false)}>
                {account.hasAvatar ? <img src={`/api/avatars/${account.id}?v=${encodeURIComponent(account.avatarUpdatedAt ?? "")}`} alt="" /> : <UserRound />}
                <span className="header-profile-name">{account.pseudo}</span>
              </Link>
            ) : (
              <button type="button" className="header-profile header-profile-bar" onClick={() => openAuth()}>
                <UserRound />
                Profil
              </button>
            )}
            <button type="button" className="header-profile header-profile-bar hidden lg:inline-flex" onClick={() => void openHistory()}>
              <History />
              Historique
            </button>
          </div>
          <div className="header-end">
            <button
              type="button"
              className="header-menu btn btn-quiet min-h-10 px-3 lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="menu-mobile"
              onClick={() => setMenuOpen((current) => !current)}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              <span className="sr-only">{menuOpen ? "Fermer le menu" : "Ouvrir le menu"}</span>
            </button>
          </div>
        </div>
      </header>
      {menuOpen ? (
        <div id="menu-mobile" className="fixed inset-0 z-30 bg-[#08080f] lg:hidden">
          <div className="mx-5 mt-24 rounded-[1.35rem] border border-white/12 bg-gradient-to-br from-white/[0.07] to-white/[0.03] p-4 backdrop-blur">
            <p className="text-[0.68rem] tracking-[0.24em] text-electric uppercase">Compte</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {account ? (
                <Link href="/profil" className="btn btn-quiet min-h-11 px-3 text-[0.68rem] tracking-[0.12em]" onClick={() => setMenuOpen(false)}>
                  {account.hasAvatar ? <img src={`/api/avatars/${account.id}?v=${encodeURIComponent(account.avatarUpdatedAt ?? "")}`} alt="" className="h-4 w-4 rounded-full object-cover" /> : <UserRound className="h-4 w-4" />}
                  {account.pseudo}
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-quiet min-h-11 px-3 text-[0.68rem] tracking-[0.12em]"
                  onClick={() => {
                    setMenuOpen(false)
                    openAuth()
                  }}
                >
                  <UserRound className="h-4 w-4" />
                  Profil
                </button>
              )}
              <button
                type="button"
                className="btn btn-quiet min-h-11 px-3 text-[0.68rem] tracking-[0.12em]"
                onClick={() => {
                  setMenuOpen(false)
                  void openHistory()
                }}
              >
                <History className="h-4 w-4" />
                Historique
              </button>
            </div>
          </div>
          <nav className="flex h-full flex-col px-5 pt-7" aria-label="Navigation mobile">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="font-display border-b border-white/10 py-3 text-4xl tracking-wide"
                aria-current={pathname === item.href ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
      {historyOpen ? (
        <div className="dialog-layer fixed inset-0 z-50 flex overflow-y-auto p-4">
          <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={closeHistory} />
          <div role="dialog" aria-modal="true" aria-labelledby="history-title" className="history-dialog glass-line relative m-auto w-full max-w-3xl rounded-[1.5rem] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs tracking-[0.22em] text-electric uppercase">
                  {history?.pseudo ?? account?.pseudo ?? "Compte"}
                </p>
                <h2 id="history-title" className="font-display mt-2 text-4xl tracking-wide">
                  HISTORIQUE
                </h2>
              </div>
              <button type="button" className="btn btn-quiet min-h-10 px-3" onClick={closeHistory}>
                <X className="h-4 w-4" />
                <span className="sr-only">Fermer</span>
              </button>
            </div>
            {historyBusy ? <p className="mt-6 text-white/70">Chargement de l’historique…</p> : null}
            {historyError ? <p className="mt-6 text-rose-200">{historyError}</p> : null}
            {!historyBusy && !historyError && history ? (
              <>
                <div ref={historyScrollRef} className={`history-scroll mt-6 grid gap-6 lg:grid-cols-2${historyExpanded ? " is-expanded" : ""}`}>
                  <section>
                    <p className="text-xs tracking-[0.18em] text-white/55 uppercase">Rechargements</p>
                    {history.recharges.length === 0 ? (
                      <p className="mt-3 text-white/60">Aucun rechargement enregistré.</p>
                    ) : (
                      <ol className="mt-3 space-y-3">
                        {history.recharges.map((recharge) => (
                          <li key={recharge.id} className="rounded-[1.1rem] border border-white/10 bg-white/5 px-4 py-3">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-sm text-white/65">{when(recharge.createdAt)}</span>
                              <strong>
                                <JetonAmount count={recharge.amountCents} />
                              </strong>
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
                  <section>
                    <p className="text-xs tracking-[0.18em] text-white/55 uppercase">Cartes achetées</p>
                    {history.purchases.length === 0 ? (
                      <p className="mt-3 text-white/60">Aucune carte achetée.</p>
                    ) : (
                      <ol className="mt-3 space-y-3">
                        {history.purchases.map((purchase) => {
                          const titles = purchase.titles && purchase.titles.length > 1 ? purchase.titles : [purchase.title]
                          return (
                            <li key={purchase.id} className="rounded-[1.1rem] border border-white/10 bg-white/5 px-4 py-4">
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-sm text-white/65">{when(purchase.createdAt)}</span>
                                <strong>
                                  <JetonAmount count={purchase.cents} />
                                </strong>
                              </div>
                              <div className="mt-3 flex flex-wrap gap-2">
                                {titles.map((title) => (
                                  <ChallengeMini key={`${purchase.id}-${title}`} title={title} cents={titles.length === 1 ? purchase.cents : 0} />
                                ))}
                              </div>
                            </li>
                          )
                        })}
                      </ol>
                    )}
                  </section>
                </div>
                {historyNeedsMore && !historyExpanded ? (
                  <button type="button" className="history-more" onClick={() => setHistoryExpanded(true)}>
                    Voir plus
                  </button>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  )
}
