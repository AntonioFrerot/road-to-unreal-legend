export type DonationProvider = "stripe" | "manual"

export type StoredDonation = {
  id: string
  amountCents: number
  currency: "eur"
  provider: DonationProvider
  donorKey: string | null
  displayName: string | null
  anonymous: boolean
  createdAt: string
}

export type Ledger = {
  processedIds: string[]
  donations: StoredDonation[]
}
