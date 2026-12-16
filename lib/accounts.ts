import { randomBytes, scrypt, timingSafeEqual } from "node:crypto"
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import { promisify } from "node:util"
import {
  canDefendPurchase,
  challengeChoosesPlayer,
  challengeStandsAlone,
  challenges,
  defendCostJetons,
  purchaseJetons,
} from "@/config/challenges"
import { wheelPrizes } from "@/config/wheel"
import {
  deleteAvatarBlob,
  isStateConflict,
  readAvatarBlob,
  readStateBlob,
  usesRemoteStore,
  writeAvatarBlob,
  writeStateBlob,
} from "@/lib/account-blob"
import { LedgerError, readLedger } from "@/lib/ledger"
import type { PublicAccount } from "@/lib/public-account"
import { syncStareaHistory } from "@/lib/starea"
import { sanitizeDisplayName } from "@/lib/text"

const playerIds = ["antonio", "andrew"] as const
type PlayerId = (typeof playerIds)[number]

type CardPlayers = { title: string; players: PlayerId[] }

type Purchase = {
  id: string
  accountId: string
  pseudo: string
  title: string
  titles?: string[]
  cents: number
  createdAt: string
  players?: PlayerId[]
  cardPlayers?: CardPlayers[]
  defendedAt?: string
  defenderId?: string
  defenderPseudo?: string
  /** Jetons payés pour la défense (pour l’alerte OBS). */
  defendCents?: number
  /** Portée au moment de la défense. */
  defendScope?: "current" | "upcoming"
  finishedAt?: string
  finishedById?: string
}

export type AccountHistoryRecharge = {
  id: string
  amountCents: number
  createdAt: string
}

export type AccountHistoryPurchase = {
  id: string
  title: string
  titles?: string[]
  cents: number
  createdAt: string
  players?: PlayerId[]
}

function selectedPlayers(value: unknown): PlayerId[] | null {
  if (!Array.isArray(value)) return null
  const unique = [...new Set(value)]
  if (unique.length === 0 || unique.length > playerIds.length) return null
  if (!unique.every((item) => item === "antonio" || item === "andrew")) return null
  return unique as PlayerId[]
}

function storedCardPlayers(value: unknown): CardPlayers[] | undefined {
  if (!Array.isArray(value)) return undefined
  const cards: CardPlayers[] = []
  for (const item of value) {
    if (!item || typeof item !== "object") continue
    const title = (item as { title?: unknown }).title
    const players = selectedPlayers((item as { players?: unknown }).players)
    if (typeof title !== "string" || !players) continue
    cards.push({ title, players: playerIds.filter((id) => players.includes(id)) })
  }
  return cards.length > 0 ? cards : undefined
}

function chosenCards(value: unknown): { ok: true; cards: CardPlayers[] } | { ok: false; error: string } {
  if (!Array.isArray(value) || value.length === 0) return { ok: false, error: "Choisissez au moins une carte." }
  const cards: CardPlayers[] = []
  for (const item of value) {
    if (!item || typeof item !== "object") return { ok: false, error: "Choisissez au moins une carte." }
    const title = (item as { title?: unknown }).title
    if (typeof title !== "string" || !challenges.some((challenge) => challenge.title === title)) {
      return { ok: false, error: "Choisissez au moins une carte." }
    }
    if (cards.some((card) => card.title === title)) return { ok: false, error: "Choisissez au moins une carte." }
    if (!challengeChoosesPlayer(title)) {
      cards.push({ title, players: [] })
      continue
    }
    const players = selectedPlayers((item as { players?: unknown }).players)
    if (!players) return { ok: false, error: "Choisissez Antonio, Andrew, ou les deux." }
    cards.push({ title, players: playerIds.filter((id) => players.includes(id)) })
  }
  if (cards.length > 1 && cards.some((card) => challengeStandsAlone(card.title))) {
    return { ok: false, error: "Retour lobby s’achète seul." }
  }
  return { ok: true, cards }
}

function storedPlayers(value: unknown): PlayerId[] | undefined {
  const players = selectedPlayers(value)
  return players ?? undefined
}

function chosenTitles(value: unknown) {
  if (!Array.isArray(value) || value.length === 0) return null
  const unique: string[] = []
  for (const item of value) {
    if (typeof item !== "string" || !challenges.some((challenge) => challenge.title === item)) return null
    if (!unique.includes(item)) unique.push(item)
  }
  return unique
}

function storedTitles(value: unknown, title: string) {
  if (!Array.isArray(value)) return undefined
  const titles = value.filter((item): item is string => typeof item === "string" && challenges.some((challenge) => challenge.title === item))
  const unique = [...new Set(titles)]
  if (unique.length < 2 && unique[0] === title) return undefined
  return unique.length > 0 ? unique : undefined
}

const purchasePath = path.join(process.cwd(), "data", "purchases.json")
const purchaseTempPath = path.join(process.cwd(), "data", "purchases.json.tmp")

async function readPurchases(): Promise<Purchase[]> {
  try {
    const raw = JSON.parse(await readFile(purchasePath, "utf8")) as unknown
    if (!Array.isArray(raw)) return []
    return raw.filter((value): value is Purchase => {
      if (!value || typeof value !== "object") return false
      const purchase = value as Purchase
      return typeof purchase.id === "string" && typeof purchase.title === "string" && typeof purchase.cents === "number"
    })
  } catch {
    return []
  }
}

async function writePurchases(purchases: Purchase[]) {
  await mkdir(path.dirname(purchasePath), { recursive: true })
  await writeFile(purchaseTempPath, `${JSON.stringify(purchases, null, 2)}\n`, "utf8")
  await unlink(purchasePath).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error
  })
  await rename(purchaseTempPath, purchasePath)
}

export type { PublicAccount }

const scryptAsync = promisify(scrypt)
const filePath = path.join(process.cwd(), "data", "accounts.json")
const tempPath = path.join(process.cwd(), "data", "accounts.json.tmp")
const creditPath = path.join(process.cwd(), "data", "credited-donations.json")
const creditTempPath = path.join(process.cwd(), "data", "credited-donations.json.tmp")
const avatarDir = path.join(process.cwd(), "data", "avatars")

const WHEEL_WAIT_MS = 24 * 60 * 60 * 1000

type StoredAccount = {
  id: string
  pseudo: string
  passwordHash: string
  sessionToken: string
  createdAt: string
  balanceCents: number
  email?: string
  avatarExt?: string
  avatarUpdatedAt?: string
  hasDonated?: boolean
  wheelSpunAt?: string
}

function spunAt(value: unknown) {
  if (typeof value !== "string") return undefined
  const time = Date.parse(value)
  if (Number.isNaN(time)) return undefined
  return new Date(time).toISOString()
}

function nextSpinAt(value: string | undefined, now = Date.now()) {
  const spun = spunAt(value)
  if (!spun) return null
  const next = Date.parse(spun) + WHEEL_WAIT_MS
  return next > now ? new Date(next).toISOString() : null
}

function frenchDelay(ms: number) {
  const minutes = Math.max(1, Math.ceil(ms / 60_000))
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours <= 0) return `${rest} min`
  if (rest === 0) return `${hours} h`
  return `${hours} h ${String(rest).padStart(2, "0")} min`
}

export type PublicPurchase = Purchase & { hasAvatar: boolean }

let queue: Promise<void> = Promise.resolve()

function exclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task)
  queue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

function samePseudo(left: string, right: string) {
  return left.localeCompare(right, "fr", { sensitivity: "base" }) === 0
}

function acceptedPseudo(value: unknown) {
  const pseudo = sanitizeDisplayName(value)
  if (!pseudo || samePseudo(pseudo, "Anonyme")) return null
  return pseudo
}

async function readAccounts(): Promise<StoredAccount[]> {
  try {
    const raw = JSON.parse(await readFile(filePath, "utf8")) as unknown
    if (!Array.isArray(raw)) return []
    return raw.filter(isAccount).map((account) => ({ ...account, balanceCents: account.balanceCents || 0 }))
  } catch {
    return []
  }
}

function isAccount(value: unknown): value is StoredAccount {
  if (!value || typeof value !== "object") return false
  const account = value as StoredAccount
  return (
    typeof account.id === "string" &&
    typeof account.pseudo === "string" &&
    typeof account.passwordHash === "string" &&
    typeof account.sessionToken === "string"
  )
}

async function writeAccounts(accounts: StoredAccount[]) {
  await mkdir(path.dirname(filePath), { recursive: true })
  await writeFile(tempPath, `${JSON.stringify(accounts, null, 2)}\n`, "utf8")
  await unlink(filePath).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error
  })
  await rename(tempPath, filePath)
}

async function readCredited(): Promise<Set<string>> {
  try {
    const raw = JSON.parse(await readFile(creditPath, "utf8")) as unknown
    if (!Array.isArray(raw)) return new Set()
    return new Set(raw.filter((item) => typeof item === "string"))
  } catch {
    return new Set()
  }
}

async function writeCredited(ids: string[]) {
  await mkdir(path.dirname(creditPath), { recursive: true })
  await writeFile(creditTempPath, `${JSON.stringify(ids, null, 2)}\n`, "utf8")
  await unlink(creditPath).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error
  })
  await rename(creditTempPath, creditPath)
}

type State = {
  accounts: StoredAccount[]
  purchases: Purchase[]
  credited: string[]
  /** Alertes OBS (polling overlay). true par défaut. */
  obsOverlayEnabled: boolean
  /** Roue des jetons. true par défaut. */
  wheelEnabled: boolean
}

function emptyState(): State {
  return { accounts: [], purchases: [], credited: [], obsOverlayEnabled: true, wheelEnabled: true }
}

function normalizeState(value: Partial<State> | null): State {
  const accounts = Array.isArray(value?.accounts) ? value.accounts.filter(isAccount) : []
  const purchases = Array.isArray(value?.purchases)
    ? value.purchases.filter((item): item is Purchase => {
        if (!item || typeof item !== "object") return false
        const purchase = item as Purchase
        if (typeof purchase.id !== "string" || typeof purchase.title !== "string" || typeof purchase.cents !== "number") return false
        purchase.players = storedPlayers(purchase.players)
        const cardPlayers = storedCardPlayers(purchase.cardPlayers)
        if (cardPlayers) purchase.cardPlayers = cardPlayers
        else delete purchase.cardPlayers
        if (typeof purchase.defendedAt !== "string") delete purchase.defendedAt
        if (typeof purchase.defenderId !== "string") delete purchase.defenderId
        if (typeof purchase.defenderPseudo !== "string" || purchase.defenderPseudo.trim().length < 2) {
          delete purchase.defenderPseudo
        } else {
          purchase.defenderPseudo = purchase.defenderPseudo.trim()
        }
        if (typeof purchase.defendCents !== "number" || !Number.isFinite(purchase.defendCents) || purchase.defendCents < 1) {
          delete purchase.defendCents
        }
        if (purchase.defendScope !== "current" && purchase.defendScope !== "upcoming") delete purchase.defendScope
        if (typeof purchase.finishedAt !== "string") delete purchase.finishedAt
        if (typeof purchase.finishedById !== "string") delete purchase.finishedById
        const titles = storedTitles(purchase.titles, purchase.title)
        if (titles) purchase.titles = titles
        else delete purchase.titles
        return true
      })
    : []
  const credited = Array.isArray(value?.credited) ? value.credited.filter((item) => typeof item === "string") : []
  return {
    accounts: accounts.map((account) => {
      const next: StoredAccount = {
        ...account,
        balanceCents: account.balanceCents || 0,
        hasDonated: account.hasDonated === true,
      }
      const spun = spunAt(account.wheelSpunAt)
      if (spun) next.wheelSpunAt = spun
      else delete next.wheelSpunAt
      if (!next.hasDonated) delete next.hasDonated
      if (typeof next.avatarUpdatedAt !== "string") delete next.avatarUpdatedAt
      if (typeof next.email !== "string" || !next.email) delete next.email
      return next
    }),
    purchases,
    credited,
    obsOverlayEnabled: value?.obsOverlayEnabled !== false,
    wheelEnabled: value?.wheelEnabled !== false,
  }
}

const remoteMemoryMs = 2 * 60 * 1000
let remoteMemory: { state: State; etag: string | null; at: number } | null = null

function rememberRemote(state: State, etag: string | null) {
  remoteMemory = { state, etag, at: Date.now() }
}

async function load(fresh = false) {
  if (await usesRemoteStore()) {
    if (!fresh && remoteMemory && Date.now() - remoteMemory.at < remoteMemoryMs) {
      return { state: remoteMemory.state, etag: remoteMemory.etag, remote: true }
    }
    const blob = await readStateBlob(fresh)
    let state = emptyState()
    if (blob.raw) {
      try {
        state = normalizeState(JSON.parse(blob.raw) as Partial<State>)
      } catch {
        return { state, etag: blob.etag, remote: true }
      }
    }
    rememberRemote(state, blob.etag)
    return { state, etag: blob.etag, remote: true }
  }
  return {
    state: normalizeState({
      accounts: await readAccounts(),
      purchases: await readPurchases(),
      credited: [...(await readCredited())],
    }),
    etag: null,
    remote: false,
  }
}

async function save(loaded: { etag: string | null; remote: boolean }, state: State) {
  if (!loaded.remote) {
    await writeAccounts(state.accounts)
    await writePurchases(state.purchases)
    await writeCredited(state.credited)
    return
  }
  rememberRemote(state, await writeStateBlob(JSON.stringify(state), loaded.etag))
}

async function update<T>(change: (state: State) => Promise<T> | T) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const loaded = await load(true)
    const draft = structuredClone(loaded.state)
    const before = JSON.stringify(draft)
    const result = await change(draft)
    if (JSON.stringify(draft) === before) return result
    try {
      await save(loaded, draft)
      return result
    } catch (error) {
      if (attempt === 7 || !isStateConflict(error)) throw error
      await new Promise((resolve) => setTimeout(resolve, 50 * (attempt + 1)))
    }
  }
  throw new Error("Le compte n’a pas pu être enregistré.")
}

const siteAdmins = ["Antonio", "AndrewFrerot"] as const

export function isSiteAdmin(pseudo: string) {
  return siteAdmins.some((admin) => pseudo.localeCompare(admin, "fr", { sensitivity: "base" }) === 0)
}

/** Contournement local uniquement : Antonio peut tourner sans don hors Vercel. */
function canSpinWithoutDonation(pseudo: string) {
  return process.env.VERCEL !== "1" && samePseudo(pseudo, "Antonio")
}

export async function adjustJetons(token: string | undefined, pseudo: unknown, amount: unknown, direction: unknown) {
  const typed = typeof pseudo === "string" ? pseudo.trim() : ""
  const jetons = typeof amount === "number" ? amount : Number(amount)
  const way = direction === "remove" ? -1 : direction === "add" ? 1 : 0
  if (typed.length < 2 || typed.length > 24 || !Number.isInteger(jetons) || jetons < 1 || jetons > 1_000_000 || way === 0) {
    return { ok: false as const, error: "Indiquez un pseudo et un montant de jetons." }
  }
  return exclusive(() =>
    update((state) => {
      const current = token ? state.accounts.find((account) => account.sessionToken === token) : undefined
      if (!current || !isSiteAdmin(current.pseudo)) return { ok: false as const, error: "Cette action est réservée." }
      const account = state.accounts.find((item) => samePseudo(item.pseudo, typed))
      if (!account) return { ok: false as const, error: "Aucun compte avec ce pseudo." }
      const next = (account.balanceCents || 0) + way * jetons
      if (next < 0) return { ok: false as const, error: "Le solde est insuffisant." }
      account.balanceCents = next
      return { ok: true as const, pseudo: account.pseudo, balanceCents: next }
    }),
  )
}

function present(account: StoredAccount): PublicAccount {
  return {
    id: account.id,
    pseudo: account.pseudo,
    email: account.email ?? null,
    balanceCents: account.balanceCents || 0,
    hasAvatar: Boolean(account.avatarExt),
    avatarUpdatedAt: account.avatarUpdatedAt ?? null,
    hasDonated: account.hasDonated === true || canSpinWithoutDonation(account.pseudo),
    nextSpinAt: nextSpinAt(account.wheelSpunAt),
    admin: isSiteAdmin(account.pseudo),
  }
}

function normalizeEmail(value: unknown) {
  if (typeof value !== "string") return null
  const email = value.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return null
  return email
}

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex")
  const hash = (await scryptAsync(password, salt, 32)) as Buffer
  return `scrypt$${salt}$${hash.toString("hex")}`
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, encoded] = stored.split("$")
  if (scheme !== "scrypt" || !salt || !encoded) return false
  const hash = (await scryptAsync(password, salt, 32)) as Buffer
  const expected = Buffer.from(encoded, "hex")
  if (expected.length !== hash.length) return false
  return timingSafeEqual(expected, hash)
}

export function normalizePassword(value: unknown) {
  if (typeof value !== "string") return null
  if (value.length < 8 || value.length > 72) return null
  return value
}

export async function createAccount(input: { pseudo: unknown; password: unknown }) {
  const pseudo = acceptedPseudo(input.pseudo)
  const password = normalizePassword(input.password)
  if (!pseudo) return { ok: false as const, error: "Choisissez un pseudo de 2 à 24 caractères, sans lien ni arobase." }
  if (!password) return { ok: false as const, error: "Le mot de passe doit contenir au moins 8 caractères." }

  return exclusive(() =>
    update(async (state) => {
      if (state.accounts.some((account) => samePseudo(account.pseudo, pseudo))) {
        return { ok: false as const, error: "Ce pseudo est déjà utilisé. Choisissez-en un autre, sinon le don créditerait le mauvais compte." }
      }
      const account: StoredAccount = {
        id: randomBytes(16).toString("hex"),
        pseudo,
        passwordHash: await hashPassword(password),
        sessionToken: randomBytes(32).toString("hex"),
        createdAt: new Date().toISOString(),
        balanceCents: 0,
      }
      state.accounts.push(account)
      return { ok: true as const, account: present(account), sessionToken: account.sessionToken }
    }),
  )
}

export async function loginAccount(input: { pseudo: unknown; password: unknown }) {
  const pseudo = acceptedPseudo(input.pseudo)
  const password = typeof input.password === "string" ? input.password : ""
  if (!pseudo || !password) return { ok: false as const, error: "Pseudo ou mot de passe incorrect." }
  if (password.length > 72) return { ok: false as const, error: "Pseudo ou mot de passe incorrect." }

  return exclusive(() =>
    update(async (state) => {
      const account = state.accounts.find((item) => samePseudo(item.pseudo, pseudo))
      if (!account || !(await verifyPassword(password, account.passwordHash))) {
        return { ok: false as const, error: "Pseudo ou mot de passe incorrect." }
      }
      account.sessionToken = randomBytes(32).toString("hex")
      return { ok: true as const, account: present(account), sessionToken: account.sessionToken }
    }),
  )
}

export async function accountFromSession(token: string | undefined): Promise<PublicAccount | null> {
  if (!token || token.length < 32) return null
  const cached = await load()
  let account = cached.state.accounts.find((item) => item.sessionToken === token)
  // Après une connexion sur une autre instance Vercel, le cache mémoire (2 min)
  // peut encore contenir l’ancien sessionToken : on relit le Blob si besoin.
  if (!account && cached.remote) {
    const fresh = await load(true)
    account = fresh.state.accounts.find((item) => item.sessionToken === token)
  }
  return account ? present(account) : null
}

export async function updateEmail(token: string | undefined, value: unknown) {
  const email = normalizeEmail(value)
  if (!email) return { ok: false as const, error: "Indiquez une adresse e-mail valide." }
  return exclusive(() =>
    update((state) => {
      const account = state.accounts.find((item) => item.sessionToken === token)
      if (!account) return { ok: false as const, error: "Connectez-vous pour modifier votre profil." }
      if (state.accounts.some((item) => item.id !== account.id && item.email === email)) {
        return { ok: false as const, error: "Cette adresse e-mail est déjà utilisée." }
      }
      account.email = email
      return { ok: true as const, account: present(account) }
    }),
  )
}

export async function updatePassword(token: string | undefined, current: unknown, next: unknown) {
  const password = normalizePassword(next)
  if (typeof current !== "string" || !current) return { ok: false as const, error: "Le mot de passe actuel est incorrect." }
  if (!password) return { ok: false as const, error: "Le nouveau mot de passe doit contenir au moins 8 caractères." }
  return exclusive(() =>
    update(async (state) => {
      const account = state.accounts.find((item) => item.sessionToken === token)
      if (!account || !(await verifyPassword(current, account.passwordHash))) {
        return { ok: false as const, error: "Le mot de passe actuel est incorrect." }
      }
      account.passwordHash = await hashPassword(password)
      return { ok: true as const, account: present(account) }
    }),
  )
}

const avatarTypes: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
}

export function avatarExtension(bytes: Buffer) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg"
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png"
  if (bytes.length >= 6 && bytes.subarray(0, 3).toString() === "GIF") return "gif"
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP") return "webp"
  return null
}

export async function saveAvatar(token: string | undefined, bytes: Buffer) {
  if (bytes.length < 16 || bytes.length > 4_000_000) {
    return { ok: false as const, error: "Choisissez une image de moins de 4 Mo." }
  }
  const ext = avatarExtension(bytes)
  if (!ext) return { ok: false as const, error: "Utilisez une image JPG, PNG, WEBP ou GIF." }
  const current = await accountFromSession(token)
  if (!current) return { ok: false as const, error: "Connectez-vous pour modifier votre photo." }
  if (await usesRemoteStore()) {
    await writeAvatarBlob(current.id, ext, bytes, avatarTypes[ext])
    for (const other of Object.keys(avatarTypes)) {
      if (other !== ext) await deleteAvatarBlob(current.id, other).catch(() => undefined)
    }
  } else {
    await mkdir(avatarDir, { recursive: true })
    await writeFile(path.join(avatarDir, `${current.id}.${ext}`), bytes)
    for (const other of Object.keys(avatarTypes)) {
      if (other !== ext) await unlink(path.join(avatarDir, `${current.id}.${other}`)).catch(() => undefined)
    }
  }
  return exclusive(() =>
    update((state) => {
      const account = state.accounts.find((item) => item.sessionToken === token)
      if (!account) return { ok: false as const, error: "Connectez-vous pour modifier votre photo." }
      account.avatarExt = ext
      account.avatarUpdatedAt = new Date().toISOString()
      return { ok: true as const, account: present(account) }
    }),
  )
}

export async function avatarFile(id: string) {
  if (!/^[a-f0-9]{32}$/.test(id)) return null
  const { state } = await load()
  const account = state.accounts.find((item) => item.id === id && item.avatarExt)
  if (!account?.avatarExt || !avatarTypes[account.avatarExt]) return null
  if (await usesRemoteStore()) {
    const bytes = await readAvatarBlob(account.id, account.avatarExt)
    return bytes ? { bytes, type: avatarTypes[account.avatarExt] } : null
  }
  try {
    const bytes = await readFile(path.join(avatarDir, `${account.id}.${account.avatarExt}`))
    return { bytes, type: avatarTypes[account.avatarExt] }
  } catch {
    return null
  }
}

export async function creditDonations(donations: { id: string; name: string; amountCents: number }[]) {
  return exclusive(() =>
    update((state) => {
      const credited = new Set(state.credited)
      for (const donation of donations) {
        if (donation.amountCents <= 0) continue
        if (samePseudo(donation.name, "Anonyme")) {
          credited.add(donation.id)
          continue
        }
        const account = state.accounts.find((item) => samePseudo(item.pseudo, donation.name))
        if (credited.has(donation.id)) {
          if (account) account.hasDonated = true
          continue
        }
        if (!account) continue
        account.balanceCents += donation.amountCents
        account.hasDonated = true
        credited.add(donation.id)
      }
      state.credited = [...credited]
    }),
  )
}

export async function buyCard(token: string | undefined, cardsInput: unknown) {
  const parsed = chosenCards(cardsInput)
  if (!parsed.ok) return parsed
  const cards = parsed.cards
  const titles = cards.map((card) => card.title)
  const cents = purchaseJetons(cards)
  const union = playerIds.filter((id) => cards.some((card) => card.players.includes(id)))
  const cardPlayers = cards.filter((card) => card.players.length > 0)
  return exclusive(() =>
    update((state) => {
      const account = state.accounts.find((item) => item.sessionToken === token)
      if (!account) return { ok: false as const, error: "Connectez-vous pour acheter une carte." }
      if (account.balanceCents < cents) {
        return { ok: false as const, error: "Solde insuffisant. Rechargez votre compte pour acheter cette carte." }
      }
      account.balanceCents -= cents
      state.purchases.unshift({
        id: randomBytes(16).toString("hex"),
        accountId: account.id,
        pseudo: account.pseudo,
        title: titles[0],
        ...(titles.length > 1 ? { titles } : {}),
        cents,
        ...(union.length > 0 ? { players: union } : {}),
        ...(cardPlayers.length > 0 ? { cardPlayers } : {}),
        createdAt: new Date().toISOString(),
      })
      state.purchases = state.purchases.slice(0, 200)
      return { ok: true as const, account: present(account) }
    }),
  )
}

export async function spinWheel(token: string | undefined) {
  return exclusive(() =>
    update((state) => {
      if (!state.wheelEnabled) {
        return { ok: false as const, error: "La roue est temporairement désactivée." }
      }
      const account = state.accounts.find((item) => item.sessionToken === token)
      if (!account) return { ok: false as const, error: "Connectez-vous ou créez un compte pour tourner la roue." }
      if (!account.hasDonated && !canSpinWithoutDonation(account.pseudo)) {
        return { ok: false as const, error: "Faites un don avec votre pseudo pour tourner la roue." }
      }
      const now = Date.now()
      const readyAt = nextSpinAt(account.wheelSpunAt, now)
      if (readyAt) {
        return { ok: false as const, error: `Prochain tour dans ${frenchDelay(Date.parse(readyAt) - now)}.` }
      }
      const index = Math.floor(Math.random() * wheelPrizes.length)
      const jetons = wheelPrizes[index]
      account.balanceCents += jetons
      account.wheelSpunAt = new Date(now).toISOString()
      return { ok: true as const, index, jetons, account: present(account) }
    }),
  )
}

function activePurchases(state: State) {
  return state.purchases
    .filter((purchase) => !purchase.defendedAt && !purchase.finishedAt)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt))
}

export async function defendPurchase(token: string | undefined, id: string) {
  return exclusive(() =>
    update((state) => {
      const account = state.accounts.find((item) => item.sessionToken === token)
      if (!account) return { ok: false as const, error: "Connectez-vous pour défendre un événement." }
      const purchase = state.purchases.find((item) => item.id === id)
      if (!purchase || purchase.defendedAt || purchase.finishedAt) {
        return { ok: false as const, error: "Cet événement ne peut plus être défendu." }
      }
      const isCurrent = activePurchases(state)[0]?.id === purchase.id
      if (purchase.accountId === account.id) return { ok: false as const, error: "Vous ne pouvez pas défendre votre propre événement." }
      if (!canDefendPurchase(purchase, isCurrent)) {
        return { ok: false as const, error: "Cet événement ne peut pas être défendu." }
      }
      const defendCents = defendCostJetons(purchase, isCurrent)
      if (defendCents == null) return { ok: false as const, error: "Cet événement ne peut pas être défendu." }
      if (account.balanceCents < defendCents) {
        return { ok: false as const, error: "Solde insuffisant. Rechargez votre compte pour défendre cet événement." }
      }
      account.balanceCents -= defendCents
      purchase.defendedAt = new Date().toISOString()
      purchase.defenderId = account.id
      purchase.defenderPseudo = account.pseudo
      purchase.defendCents = defendCents
      purchase.defendScope = isCurrent ? "current" : "upcoming"
      return { ok: true as const, account: present(account) }
    }),
  )
}

export async function finishPurchase(token: string | undefined, id: string) {
  return exclusive(() =>
    update((state) => {
      const account = state.accounts.find((item) => item.sessionToken === token)
      if (!account || !isSiteAdmin(account.pseudo)) return { ok: false as const, error: "Cette action est réservée." }
      const purchase = state.purchases.find((item) => item.id === id)
      const current = activePurchases(state)[0]
      if (!purchase || !current || purchase.id !== current.id) {
        return { ok: false as const, error: "Cet événement n’est plus en cours." }
      }
      purchase.finishedAt = new Date().toISOString()
      purchase.finishedById = account.id
      return { ok: true as const }
    }),
  )
}

function presentPurchase(state: State, purchase: Purchase): PublicPurchase {
  const account = state.accounts.find((item) => item.id === purchase.accountId)
  return {
    ...purchase,
    pseudo: account?.pseudo ?? purchase.pseudo,
    hasAvatar: Boolean(account?.avatarExt),
    accountId: account?.id ?? purchase.accountId,
  }
}

export async function listPurchases(): Promise<PublicPurchase[]> {
  const { state } = await load()
  return activePurchases(state).map((purchase) => presentPurchase(state, purchase))
}

function pastEndedAt(purchase: Purchase) {
  return purchase.defendedAt ?? purchase.finishedAt ?? ""
}

export async function listEventBoards() {
  const { state } = await load()
  const active = activePurchases(state).map((purchase) => presentPurchase(state, purchase))
  const past = state.purchases
    .filter((purchase) => Boolean(purchase.finishedAt) || Boolean(purchase.defendedAt))
    .map((purchase) => presentPurchase(state, purchase))
    .sort((left, right) => pastEndedAt(right).localeCompare(pastEndedAt(left)))
  return {
    current: active[0] ?? null,
    upcoming: active.slice(1),
    past,
  }
}

export type OverlayAlert = {
  id: string
  type: "purchase" | "defend"
  scope?: "current" | "upcoming"
  pseudo: string
  cents: number
  title: string
  titles?: string[]
  at: string
}

/** @deprecated Prefer OverlayAlert */
export type OverlayPurchaseAlert = OverlayAlert

function overlayEventKey(kind: "buy" | "defend", purchaseId: string, at: string) {
  return `${kind}:${purchaseId}:${at}`
}

function buildOverlayAlerts(state: State): OverlayAlert[] {
  const alerts: OverlayAlert[] = []
  for (const purchase of state.purchases) {
    alerts.push({
      id: overlayEventKey("buy", purchase.id, purchase.createdAt),
      type: "purchase",
      pseudo: purchase.pseudo,
      cents: purchase.cents,
      title: purchase.title,
      ...(purchase.titles && purchase.titles.length > 1 ? { titles: purchase.titles } : {}),
      at: purchase.createdAt,
    })
    if (!purchase.defendedAt || (!purchase.defenderId && !purchase.defenderPseudo)) continue
    const defender = purchase.defenderId ? state.accounts.find((account) => account.id === purchase.defenderId) : undefined
    const scope = purchase.defendScope === "current" || purchase.defendScope === "upcoming" ? purchase.defendScope : "upcoming"
    const cents = typeof purchase.defendCents === "number" && purchase.defendCents > 0 ? purchase.defendCents : purchase.cents
    alerts.push({
      id: overlayEventKey("defend", purchase.id, purchase.defendedAt),
      type: "defend",
      scope,
      pseudo: purchase.defenderPseudo?.trim() || defender?.pseudo || "Inconnu",
      cents,
      title: purchase.title,
      ...(purchase.titles && purchase.titles.length > 1 ? { titles: purchase.titles } : {}),
      at: purchase.defendedAt,
    })
  }
  return alerts.sort((left, right) => {
    const byTime = left.at.localeCompare(right.at)
    return byTime !== 0 ? byTime : left.id.localeCompare(right.id)
  })
}

/** Fil overlay OBS (achats + défenses) : à la 1re lecture, pas d’historique, seulement le curseur. */
export async function listOverlayPurchaseAlerts(cursor: string | null): Promise<{
  cursor: string
  items: OverlayAlert[]
  disabled?: boolean
}> {
  const { state } = await load()
  if (!state.obsOverlayEnabled) {
    return { cursor: cursor ?? "", items: [], disabled: true }
  }
  const ordered = buildOverlayAlerts(state)
  const latest = ordered.at(-1)?.id ?? ""
  if (!cursor) return { cursor: latest, items: [], disabled: false }

  const index = ordered.findIndex((item) => item.id === cursor)
  if (index === -1) {
    // Curseur inconnu / ancien format : ne pas rejouer l’historique.
    return { cursor: latest, items: [], disabled: false }
  }

  return { cursor: latest || cursor, items: ordered.slice(index + 1), disabled: false }
}

export async function setObsOverlayEnabled(token: string | undefined, enabled: boolean) {
  return exclusive(() =>
    update((state) => {
      const account = state.accounts.find((item) => item.sessionToken === token)
      if (!account || !isSiteAdmin(account.pseudo)) {
        return { ok: false as const, error: "Cette action est réservée." }
      }
      state.obsOverlayEnabled = enabled
      return { ok: true as const, obsOverlayEnabled: state.obsOverlayEnabled }
    }),
  )
}

export async function setWheelEnabled(token: string | undefined, enabled: boolean) {
  return exclusive(() =>
    update((state) => {
      const account = state.accounts.find((item) => item.sessionToken === token)
      if (!account || !isSiteAdmin(account.pseudo)) {
        return { ok: false as const, error: "Cette action est réservée." }
      }
      state.wheelEnabled = enabled
      return { ok: true as const, wheelEnabled: state.wheelEnabled }
    }),
  )
}

export async function getWheelEnabled() {
  const { state } = await load()
  return state.wheelEnabled !== false
}

export async function accountHistory(token: string | undefined) {
  if (!token || token.length < 32) return null
  const { state } = await load()
  const current = state.accounts.find((item) => item.sessionToken === token)
  if (!current) return null

  const recharges: AccountHistoryRecharge[] = []
  const seen = new Set<string>()
  try {
    for (const donation of await syncStareaHistory()) {
      if (seen.has(donation.id) || samePseudo(donation.name, "Anonyme") || !samePseudo(donation.name, current.pseudo)) continue
      seen.add(donation.id)
      recharges.push({ id: donation.id, amountCents: donation.amountCents, createdAt: donation.createdAt })
    }
  } catch {
    // L'historique déjà connu reste affiché.
  }
  try {
    for (const donation of (await readLedger()).donations) {
      if (seen.has(donation.id) || donation.anonymous || !donation.displayName || !samePseudo(donation.displayName, current.pseudo)) continue
      seen.add(donation.id)
      recharges.push({ id: donation.id, amountCents: donation.amountCents, createdAt: donation.createdAt })
    }
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error
  }

  const purchases: AccountHistoryPurchase[] = state.purchases
    .filter((purchase) => purchase.accountId === current.id)
    .map((purchase) => ({
      id: purchase.id,
      title: purchase.title,
      titles: purchase.titles,
      cents: purchase.cents,
      createdAt: purchase.createdAt,
      players: purchase.players,
    }))
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))

  return {
    pseudo: current.pseudo,
    recharges: recharges.sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    purchases,
  }
}

export async function adminSnapshot(token: string | undefined) {
  if (!token || token.length < 32) return null
  const { state } = await load()
  const current = state.accounts.find((account) => account.sessionToken === token)
  if (!current || !isSiteAdmin(current.pseudo)) return null
  return {
    obsOverlayEnabled: state.obsOverlayEnabled !== false,
    wheelEnabled: state.wheelEnabled !== false,
    accounts: state.accounts
      .map((account) => ({
        id: account.id,
        pseudo: account.pseudo,
        email: account.email ?? null,
        hasAvatar: Boolean(account.avatarExt),
        avatarUpdatedAt: account.avatarUpdatedAt ?? null,
        createdAt: account.createdAt,
        balanceCents: account.balanceCents || 0,
      }))
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    purchases: state.purchases.map((purchase) => ({
      id: purchase.id,
      accountId: purchase.accountId,
      title: purchase.title,
      titles: purchase.titles,
      cents: purchase.cents,
      createdAt: purchase.createdAt,
      players: purchase.players,
      cardPlayers: purchase.cardPlayers,
      defendedAt: purchase.defendedAt,
      finishedAt: purchase.finishedAt,
    })),
  }
}

