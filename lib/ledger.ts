import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import type { Ledger, StoredDonation } from "@/lib/ledger-types"
import { sanitizeDisplayName } from "@/lib/text"

const filePath = path.join(process.cwd(), "data", "donations.json")
const tempPath = path.join(process.cwd(), "data", "donations.json.tmp")

export class LedgerError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "LedgerError"
  }
}

const empty = (): Ledger => ({ processedIds: [], donations: [] })

let chain: Promise<unknown> = Promise.resolve()

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = chain.then(task, task)
  chain = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

function parseDonation(input: unknown): StoredDonation | null {
  if (!input || typeof input !== "object") return null
  const value = input as Record<string, unknown>
  if (typeof value.id !== "string" || !/^[a-zA-Z0-9_-]{4,120}$/.test(value.id)) return null
  if (typeof value.amountCents !== "number" || !Number.isInteger(value.amountCents)) return null
  if (value.amountCents < 1 || value.amountCents > 100_000_000) return null
  if (value.currency !== "eur") return null
  if (value.provider !== "stripe" && value.provider !== "manual") return null
  if (value.anonymous !== true && value.anonymous !== false) return null
  if (typeof value.createdAt !== "string" || Number.isNaN(Date.parse(value.createdAt))) return null

  const donorKey =
    typeof value.donorKey === "string" &&
    value.donorKey.length >= 4 &&
    value.donorKey.length <= 200
      ? value.donorKey
      : null

  return {
    id: value.id,
    amountCents: value.amountCents,
    currency: "eur",
    provider: value.provider,
    donorKey,
    displayName: value.anonymous ? null : sanitizeDisplayName(value.displayName),
    anonymous: value.anonymous,
    createdAt: new Date(value.createdAt).toISOString(),
  }
}

function normalize(raw: unknown): Ledger {
  if (!raw || typeof raw !== "object") throw new LedgerError("Registre des dons illisible")
  const value = raw as Record<string, unknown>
  if (!Array.isArray(value.donations) || !Array.isArray(value.processedIds)) {
    throw new LedgerError("Registre des dons illisible")
  }

  const processedIds = value.processedIds.filter(
    (id): id is string => typeof id === "string" && id.length > 0 && id.length <= 200,
  )
  const donations: StoredDonation[] = []
  const seen = new Set<string>()

  for (const item of value.donations) {
    const donation = parseDonation(item)
    if (!donation || seen.has(donation.id)) continue
    seen.add(donation.id)
    donations.push(donation)
  }

  return { processedIds, donations }
}

export async function readLedger(): Promise<Ledger> {
  try {
    const text = await readFile(filePath, "utf8")
    return normalize(JSON.parse(text))
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === "ENOENT") return empty()
    if (error instanceof LedgerError) throw error
    throw new LedgerError("Registre des dons illisible")
  }
}

async function persist(ledger: Ledger) {
  await mkdir(path.dirname(filePath), { recursive: true })
  const json = `${JSON.stringify(ledger, null, 2)}\n`
  await writeFile(tempPath, json, "utf8")
  await unlink(filePath).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error
  })
  await rename(tempPath, filePath)
}

export function recordDonation(input: {
  eventId: string
  aliases: string[]
  donation: StoredDonation
}) {
  return enqueue(async () => {
    const ledger = await readLedger()
    const known = new Set(ledger.processedIds)
    const duplicate =
      known.has(input.eventId) ||
      input.aliases.some((id) => known.has(id)) ||
      ledger.donations.some((donation) => donation.id === input.donation.id)

    if (duplicate) return { created: false as const }

    ledger.processedIds.push(input.eventId, ...input.aliases, input.donation.id)
    ledger.donations.push(input.donation)
    await persist(ledger)
    return { created: true as const }
  })
}
