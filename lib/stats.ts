import { readFile } from "node:fs/promises"
import path from "node:path"
import type { StoredDonation } from "@/lib/ledger-types"
import { LedgerError, readLedger } from "@/lib/ledger"
import { cumulativeSeries, rankDonors, type RankedDonor } from "@/lib/ranking"
import { stareaCampaign, syncStareaHistory, type StareaDonation, type StareaStanding } from "@/lib/starea"

export type PublicStats = {
  donationsCents: number | null
  donationCount: number | null
  lobbyReturns: number | null
  matchesPlayed: number | null
  series: { day: string; label: string; cents: number }[]
  leaders: RankedDonor[]
  ledgerReady: boolean
}

function parseCount(value: unknown): number | null {
  if (value === null || value === undefined) return null
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 1_000_000) {
    return null
  }
  return value
}

async function readManualStats() {
  try {
    const text = await readFile(path.join(process.cwd(), "data", "stats.json"), "utf8")
    const raw = JSON.parse(text) as Record<string, unknown>
    return {
      lobbyReturns: parseCount(raw.lobbyReturns),
      matchesPlayed: parseCount(raw.matchesPlayed),
    }
  } catch {
    return { lobbyReturns: null, matchesPlayed: null }
  }
}

function fromStarea(donation: StareaDonation): StoredDonation {
  const anonymous = donation.name.localeCompare("Anonyme", "fr", { sensitivity: "base" }) === 0
  return {
    id: donation.id,
    amountCents: donation.amountCents,
    currency: "eur",
    provider: "manual",
    donorKey: anonymous ? null : `starea:${donation.name.toLocaleLowerCase("fr")}`,
    displayName: anonymous ? null : donation.name,
    anonymous,
    createdAt: donation.createdAt,
  }
}

function applyStandings(leaders: RankedDonor[], standings: StareaStanding[]) {
  const rows = new Map<string, RankedDonor>()
  for (const leader of leaders) rows.set(leader.name.toLocaleLowerCase("fr"), { ...leader })
  for (const standing of standings) {
    const anonymous = standing.name.localeCompare("Anonyme", "fr", { sensitivity: "base" }) === 0
    const key = standing.name.toLocaleLowerCase("fr")
    const current = rows.get(key)
    if (!current) {
      rows.set(key, { position: 0, name: standing.name, amountCents: standing.amountCents, anonymous })
      continue
    }
    current.amountCents = Math.max(current.amountCents, standing.amountCents)
  }
  return [...rows.values()]
    .sort((a, b) => b.amountCents - a.amountCents)
    .map((donor, index) => ({ ...donor, position: index + 1 }))
}

export async function loadPublicStats(): Promise<PublicStats> {
  const manual = await readManualStats()
  let ledgerDonations: StoredDonation[] = []
  try {
    ledgerDonations = (await readLedger()).donations
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error
  }

  let history: StareaDonation[] = []
  try {
    history = await syncStareaHistory()
  } catch {
    history = []
  }
  const campaign = stareaCampaign()
  const seen = new Set<string>()
  const donations: StoredDonation[] = []
  for (const donation of [...ledgerDonations, ...history.map(fromStarea)]) {
    if (seen.has(donation.id)) continue
    seen.add(donation.id)
    donations.push(donation)
  }

  const raised = donations.reduce((sum, donation) => sum + donation.amountCents, 0)
  const fromStandings = campaign.standings.reduce((sum, row) => sum + row.amountCents, 0)
  const donationsCents = Math.max(raised, fromStandings, campaign.globalCents)
  const ready = donations.length > 0 || campaign.standings.length > 0 || campaign.globalCents > 0 || ledgerDonations.length > 0

  if (!ready && ledgerDonations.length === 0 && history.length === 0) {
    return {
      donationsCents: donations.length === 0 && campaign.globalCents === 0 ? 0 : donationsCents,
      donationCount: donations.length,
      lobbyReturns: manual.lobbyReturns,
      matchesPlayed: manual.matchesPlayed,
      series: cumulativeSeries(donations),
      leaders: [],
      ledgerReady: true,
    }
  }

  return {
    donationsCents,
    donationCount: Math.max(donations.length, campaign.standings.length),
    lobbyReturns: manual.lobbyReturns,
    matchesPlayed: manual.matchesPlayed,
    series: cumulativeSeries(donations),
    leaders: applyStandings(rankDonors(donations), campaign.standings),
    ledgerReady: true,
  }
}
