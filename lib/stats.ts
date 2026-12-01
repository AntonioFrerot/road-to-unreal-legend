import { readFile } from "node:fs/promises"
import path from "node:path"
import { LedgerError, readLedger } from "@/lib/ledger"
import { cumulativeSeries, rankDonors, type RankedDonor } from "@/lib/ranking"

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

export async function loadPublicStats(): Promise<PublicStats> {
  const manual = await readManualStats()

  try {
    const ledger = await readLedger()
    const donationsCents = ledger.donations.reduce((sum, donation) => sum + donation.amountCents, 0)
    return {
      donationsCents,
      donationCount: ledger.donations.length,
      lobbyReturns: manual.lobbyReturns,
      matchesPlayed: manual.matchesPlayed,
      series: cumulativeSeries(ledger.donations),
      leaders: rankDonors(ledger.donations),
      ledgerReady: true,
    }
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error
    return {
      donationsCents: null,
      donationCount: null,
      lobbyReturns: manual.lobbyReturns,
      matchesPlayed: manual.matchesPlayed,
      series: [],
      leaders: [],
      ledgerReady: false,
    }
  }
}
