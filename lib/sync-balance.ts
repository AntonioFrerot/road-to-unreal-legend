import { creditDonations } from "@/lib/accounts"
import { syncStareaHistory } from "@/lib/starea"

const syncGapMs = 2 * 60 * 1000
let lastSync = 0

export async function syncBalances() {
  const now = Date.now()
  if (now - lastSync < syncGapMs) return
  lastSync = now
  try {
    const donations = await syncStareaHistory()
    await creditDonations(donations)
  } catch {
    // Le solde déjà enregistré reste affiché.
  }
}
