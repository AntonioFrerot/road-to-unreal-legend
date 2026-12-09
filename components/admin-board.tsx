import { cookies } from "next/headers"
import { connection } from "next/server"
import { AdminGrant } from "@/components/admin-grant"
import { AdminObsToggle } from "@/components/admin-obs-toggle"
import { AdminWheelToggle } from "@/components/admin-wheel-toggle"
import { JetonAmount } from "@/components/jeton-amount"
import { Container } from "@/components/ui"
import { loadAdminBoard, type AdminPurchase } from "@/lib/admin"
import { SESSION_COOKIE } from "@/lib/session"

function when(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso))
}

function cardNames(purchase: AdminPurchase) {
  return purchase.titles && purchase.titles.length > 1 ? purchase.titles.join(" + ") : purchase.title
}

function playerNames(players: AdminPurchase["players"]) {
  if (!players?.length) return null
  return players.map((player) => (player === "antonio" ? "Antonio" : "Andrew")).join(" et ")
}

export async function AdminBoard() {
  await connection()
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const board = await loadAdminBoard(token)
  if (!board) {
    return (
      <Container className="max-w-xl">
        <h1 className="font-display text-5xl tracking-[0.04em]">ADMIN</h1>
        <p className="mt-4 text-white/70">Cette page est réservée.</p>
      </Container>
    )
  }
  const { accounts, obsOverlayEnabled, wheelEnabled } = board

  return (
    <Container className="grid gap-6">
      <div>
        <p className="text-xs tracking-[0.22em] text-rose-300 uppercase">Réservé aux admins</p>
        <h1 className="font-display mt-2 text-5xl tracking-[0.04em]">COMPTES</h1>
        <p className="mt-3 text-white/65">{accounts.length} compte{accounts.length > 1 ? "s" : ""}</p>
      </div>
      <AdminObsToggle enabled={obsOverlayEnabled} />
      <AdminWheelToggle enabled={wheelEnabled} />
      <AdminGrant />
      {accounts.map((account) => (
        <article key={account.id} className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5 sm:p-6">
          <div className="flex items-center gap-4">
            {account.hasAvatar ? (
              <img
                src={`/api/avatars/${account.id}?v=${encodeURIComponent(account.avatarUpdatedAt ?? "")}`}
                alt=""
                className="h-16 w-16 rounded-full object-cover"
              />
            ) : (
              <span className="grid h-16 w-16 place-items-center rounded-full bg-white/10 font-display text-3xl">
                {account.pseudo.slice(0, 1).toUpperCase()}
              </span>
            )}
            <div>
              <h2 className="text-2xl text-white">{account.pseudo}</h2>
              <p className="mt-1 text-sm text-white/55">Compte créé le {when(account.createdAt)}</p>
            </div>
          </div>
          <p className="mt-4 text-white">
            {account.email ? account.email : <span className="text-white/50">Aucune adresse e-mail</span>}
          </p>
          <p className="mt-2 text-sm text-white/70">
            Solde <JetonAmount count={account.balanceCents} />
          </p>

          <h3 className="mt-6 text-xs tracking-[0.18em] text-white/55 uppercase">Rechargements</h3>
          {account.recharges.length === 0 ? (
            <p className="mt-2 text-sm text-white/50">Aucun rechargement enregistré.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {account.recharges.map((recharge) => (
                <li key={recharge.id} className="flex items-center justify-between gap-3 text-sm text-white/80">
                  <span>{when(recharge.createdAt)}</span>
                  <JetonAmount count={recharge.amountCents} />
                </li>
              ))}
            </ul>
          )}

          <h3 className="mt-6 text-xs tracking-[0.18em] text-white/55 uppercase">Cartes achetées</h3>
          {account.purchases.length === 0 ? (
            <p className="mt-2 text-sm text-white/50">Aucune carte.</p>
          ) : (
            <ul className="mt-2 space-y-3">
              {account.purchases.map((purchase) => {
                const players = playerNames(purchase.players)
                return (
                  <li key={purchase.id} className="rounded-2xl border border-white/10 px-4 py-3">
                    <p className="text-white">{cardNames(purchase)}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/65">
                      <JetonAmount count={purchase.cents} />
                      {players ? <span>{players}</span> : null}
                      <span>{when(purchase.createdAt)}</span>
                      {purchase.defendedAt ? <span>Défendu</span> : null}
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </article>
      ))}
    </Container>
  )
}
