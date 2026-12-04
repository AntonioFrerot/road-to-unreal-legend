import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import { connection } from "next/server"
import { sanitizeDisplayName } from "@/lib/text"

export type StareaDonation = {
  id: string
  name: string
  amountCents: number
  message: string | null
  createdAt: string
}

const filePath = path.join(process.cwd(), "data", "starea-history.json")
const tempPath = path.join(process.cwd(), "data", "starea-history.json.tmp")
const memory = new Map<string, StareaDonation>()

export type StareaStanding = {
  name: string
  amountCents: number
}

let standings: StareaStanding[] = []
let globalCents = 0

function eurosToCents(value: unknown) {
  const amount = typeof value === "number" ? value : typeof value === "string" ? Number(value.replace(",", ".")) : NaN
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000) return null
  return Math.round(amount * 100)
}

function captureCampaign(payload: unknown) {
  if (!payload || typeof payload !== "object") return
  const root = payload as Record<string, unknown>
  const snapshot = root.snapshot && typeof root.snapshot === "object" ? (root.snapshot as Record<string, unknown>) : root
  const global = eurosToCents(snapshot.globalTotal)
  if (global) globalCents = global
  if (!Array.isArray(snapshot.personalTop)) return
  const next: StareaStanding[] = []
  for (const item of snapshot.personalTop) {
    if (!item || typeof item !== "object") continue
    const row = item as Record<string, unknown>
    const name = sanitizeDisplayName(row.pseudo ?? row.name)
    const amountCents = eurosToCents(row.total ?? row.amount)
    if (!name || !amountCents) continue
    next.push({ name, amountCents })
  }
  if (next.length) standings = next
}

export function stareaCampaign() {
  return { standings, globalCents }
}

async function widgetKey() {
  await connection()
  return process.env.STAREA_WIDGET_KEY?.trim() || ""
}

function centsFrom(value: unknown): number | null {
  const amount = typeof value === "number" ? value : typeof value === "string" ? Number(value.replace(",", ".")) : NaN
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000) return null
  const cents = Math.round(amount * 100)
  return cents >= 1 ? cents : null
}

function asDonation(input: unknown): StareaDonation | null {
  if (!input || typeof input !== "object") return null
  const value = input as Record<string, unknown>
  const rawId = value.id ?? value.donationId
  if (rawId === undefined || rawId === null) return null
  const id = `starea-${String(rawId).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80)}`
  if (id.length < 8) return null
  const amountCents = centsFrom(value.amount ?? value.montant ?? value.euro)
  if (amountCents === null) return null
  const name = sanitizeDisplayName(value.pseudo ?? value.name ?? value.donor) ?? "Anonyme"
  const message =
    typeof value.message === "string"
      ? value.message.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim().slice(0, 180) || null
      : null
  const created =
    typeof value.createdAt === "string" && !Number.isNaN(Date.parse(value.createdAt))
      ? new Date(value.createdAt).toISOString()
      : new Date().toISOString()
  return { id, name, amountCents, message, createdAt: created }
}

function collect(input: unknown, into: StareaDonation[]) {
  const donation = asDonation(input)
  if (donation) into.push(donation)
  if (!input || typeof input !== "object") return
  const value = input as Record<string, unknown>
  for (const key of ["donation", "lastPersonalDonation", "recent", "events"]) {
    const child = value[key]
    if (Array.isArray(child)) child.forEach((item) => collect(item, into))
    else if (child && typeof child === "object") collect(child, into)
  }
  const snapshot = value.snapshot
  if (snapshot && snapshot !== input) collect(snapshot, into)
}

async function readFileHistory(): Promise<StareaDonation[]> {
  try {
    const raw = JSON.parse(await readFile(filePath, "utf8")) as unknown
    if (!Array.isArray(raw)) return []
    return raw.map(asDonation).filter((item): item is StareaDonation => item !== null)
  } catch {
    return []
  }
}

async function writeHistory(donations: StareaDonation[]) {
  await mkdir(path.dirname(filePath), { recursive: true })
  await writeFile(tempPath, `${JSON.stringify(donations, null, 2)}\n`, "utf8")
  await unlink(filePath).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error
  })
  await rename(tempPath, filePath)
}

function cookieHeader(headers: Headers) {
  const listed = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : []
  const parts = listed.length > 0 ? listed : [headers.get("set-cookie") ?? ""]
  return parts
    .map((part) => part.split(";")[0]?.trim())
    .filter((part) => part?.includes("="))
    .join("; ")
}

async function fetchTick(): Promise<unknown> {
  const key = await widgetKey()
  if (!key) return null
  const pageUrl = new URL("https://starea.app/bigevent/")
  pageUrl.searchParams.set("key", key)
  const page = await fetch(pageUrl, { cache: "no-store" })
  if (!page.ok) return null
  const html = await page.text()
  const csrf = html.match(/"csrf":"([a-f0-9]+)"/)?.[1] ?? ""
  const cookie = cookieHeader(page.headers)
  const url = new URL("https://starea.app/bigevent/index.php")
  url.searchParams.set("key", key)
  url.searchParams.set("action", "tick")
  const response = await fetch(url, {
    method: "POST",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "X-Bigevent-CSRF": csrf,
      Cookie: cookie,
    },
    body: JSON.stringify({
      mediaRevision: 4,
      cursor: null,
      campaignPeriod: null,
      ready: false,
      maxi: false,
    }),
  })
  if (!response.ok) return null
  return response.json()
}

export async function syncStareaHistory(): Promise<StareaDonation[]> {
  const stored = await readFileHistory()
  for (const donation of stored) memory.set(donation.id, donation)

  try {
    const payload = await fetchTick()
    captureCampaign(payload)
    const found: StareaDonation[] = []
    collect(payload, found)
    let changed = false
    for (const donation of found) {
      if (memory.has(donation.id)) continue
      memory.set(donation.id, donation)
      changed = true
    }
    if (changed) {
      const next = [...memory.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 200)
      await writeHistory(next).catch(() => undefined)
    }
  } catch {
    // Le widget reste facultatif : la page affiche l'historique déjà connu.
  }

  return [...memory.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
