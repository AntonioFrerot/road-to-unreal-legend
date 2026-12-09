import { adminSnapshot } from "@/lib/accounts"
import { LedgerError, readLedger } from "@/lib/ledger"
import { syncStareaHistory } from "@/lib/starea"

export type AdminRecharge = {
  id: string
  amountCents: number
  createdAt: string
}

export type AdminPurchase = {
  id: string
  title: string
  titles?: string[]
  cents: number
  createdAt: string
  players?: Array<"antonio" | "andrew">
  defendedAt?: string
}

export type AdminAccount = {
  id: string
  pseudo: string
  email: string | null
  hasAvatar: boolean
  avatarUpdatedAt: string | null
  createdAt: string
  balanceCents: number
  recharges: AdminRecharge[]
  purchases: AdminPurchase[]
}

function sameName(left: string, right: string) {
  return left.localeCompare(right, "fr", { sensitivity: "base" }) === 0
}

export async function loadAdminBoard(token: string | undefined): Promise<{
  accounts: AdminAccount[]
  obsOverlayEnabled: boolean
  wheelEnabled: boolean
} | null> {
  const snapshot = await adminSnapshot(token)
  if (!snapshot) return null

  const donations: Array<AdminRecharge & { name: string }> = []
  try {
    for (const donation of await syncStareaHistory()) {
      donations.push({ id: donation.id, name: donation.name, amountCents: donation.amountCents, createdAt: donation.createdAt })
    }
  } catch {
    // L'historique déjà connu reste affiché.
  }
  try {
    for (const donation of (await readLedger()).donations) {
      if (!donation.displayName || donation.anonymous) continue
      donations.push({
        id: donation.id,
        name: donation.displayName,
        amountCents: donation.amountCents,
        createdAt: donation.createdAt,
      })
    }
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error
  }

  const seen = new Set<string>()
  const accounts = snapshot.accounts.map((account) => {
    const recharges = donations
      .filter((donation) => {
        if (seen.has(donation.id) || sameName(donation.name, "Anonyme") || !sameName(donation.name, account.pseudo)) return false
        seen.add(donation.id)
        return true
      })
      .map(({ id, amountCents, createdAt }) => ({ id, amountCents, createdAt }))
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    const purchases = snapshot.purchases
      .filter((purchase) => purchase.accountId === account.id)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    return { ...account, recharges, purchases }
  })
  return {
    accounts,
    obsOverlayEnabled: snapshot.obsOverlayEnabled !== false,
    wheelEnabled: snapshot.wheelEnabled !== false,
  }
}
