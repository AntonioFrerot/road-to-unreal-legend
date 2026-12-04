import { creditDonations } from "@/lib/accounts"
import { syncStareaHistory } from "@/lib/starea"

export async function syncBalances() {
  try {
    const donations = await syncStareaHistory()
    await creditDonations(donations)
  } catch {
    // Le solde déjà enregistré reste affiché.
  }
}
