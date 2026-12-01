import type { StoredDonation } from "@/lib/ledger-types"

export const RANKING_PAGE_SIZE = 20

export type RankedDonor = {
  position: number
  name: string
  amountCents: number
  anonymous: boolean
}

type Group = {
  name: string
  amountCents: number
  firstAt: string
  latestAt: string
}

export function rankDonors(donations: StoredDonation[]): RankedDonor[] {
  const groups = new Map<string, Group>()

  for (const donation of donations) {
    const identified = !donation.anonymous && Boolean(donation.donorKey)
    const key = identified ? `donor:${donation.donorKey}` : `single:${donation.id}`
    const name =
      donation.anonymous || !donation.displayName ? "Anonyme" : donation.displayName
    const current = groups.get(key)

    if (!current) {
      groups.set(key, {
        name,
        amountCents: donation.amountCents,
        firstAt: donation.createdAt,
        latestAt: donation.createdAt,
      })
      continue
    }

    current.amountCents += donation.amountCents
    if (donation.createdAt < current.firstAt) current.firstAt = donation.createdAt
    if (
      !donation.anonymous &&
      donation.displayName &&
      donation.createdAt >= current.latestAt
    ) {
      current.name = donation.displayName
      current.latestAt = donation.createdAt
    }
  }

  return [...groups.values()]
    .sort((a, b) => {
      if (b.amountCents !== a.amountCents) return b.amountCents - a.amountCents
      return a.firstAt.localeCompare(b.firstAt)
    })
    .map((group, index) => ({
      position: index + 1,
      name: group.name,
      amountCents: group.amountCents,
      anonymous: group.name === "Anonyme",
    }))
}

export function paginateDonors(donors: RankedDonor[], requestedPage: number) {
  const totalPages = Math.max(1, Math.ceil(donors.length / RANKING_PAGE_SIZE))
  const current = Math.min(Math.max(requestedPage, 1), totalPages)
  const start = (current - 1) * RANKING_PAGE_SIZE
  return {
    donors: donors.slice(start, start + RANKING_PAGE_SIZE),
    current,
    totalPages,
    total: donors.length,
  }
}

export type ChartPoint = {
  day: string
  label: string
  cents: number
}

export function cumulativeSeries(donations: StoredDonation[]): ChartPoint[] {
  const totals = new Map<string, number>()

  for (const donation of donations) {
    const day = parisDayKey(donation.createdAt)
    if (!day) continue
    totals.set(day, (totals.get(day) ?? 0) + donation.amountCents)
  }

  const days = [...totals.keys()].sort()
  let running = 0
  return days.map((day) => {
    running += totals.get(day) ?? 0
    return { day, label: formatChartDay(day), cents: running }
  })
}

function parisDayKey(iso: string): string | null {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
}

function formatChartDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number)
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, date)))
}
