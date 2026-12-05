import { cardJetons } from "@/lib/text"

export const challenges = [
  { cents: 99, title: "Une game avec une seule arme (shield, etc. autorisés)", look: "shield", place: "gallery" },
  { cents: 199, title: "Une game en serveur Asie", look: "asia", place: "gallery" },
  { cents: 399, title: "Une game les yeux bandés", look: "blind", place: "gallery" },
  { cents: 199, title: "Une game en 30 fps", look: "fps", place: "gallery" },
  { cents: 99, title: "Une game qu’avec des items légendaires", look: "legend", place: "gallery" },
  { cents: 99, title: "Une game sans chaise", look: "chair", place: "gallery" },
  { cents: 299, title: "Une game à la pioche (shield, etc. non autorisés)", look: "pick", place: "gallery" },
  { cents: 199, title: "Une game sans construction", look: "build", place: "gallery" },
  { cents: 499, title: "Jouer une game avec nous", look: "together", place: "center" },
  { cents: 999, title: "Retour lobby", look: "lobby", place: "rare" },
] as const

export const TOGETHER_TITLE = "Jouer une game avec nous"
export const ASIA_TITLE = "Une game en serveur Asie"
export const LOBBY_TITLE = "Retour lobby"

const sharedCards = new Set<string>([ASIA_TITLE, TOGETHER_TITLE, LOBBY_TITLE])

export function challengeChoosesPlayer(title: string) {
  return !sharedCards.has(title)
}

export function challengeStandsAlone(title: string) {
  return title === LOBBY_TITLE
}

export function purchaseJetons(cards: readonly { title: string; players?: readonly string[] }[]) {
  let total = 0
  for (const card of cards) {
    const challenge = challenges.find((item) => item.title === card.title)
    if (!challenge) continue
    total += cardJetons(challenge.cents)
    if (challengeChoosesPlayer(card.title) && card.players?.length === 2) total += 100
  }
  return total
}

export function challengeForAmount(cents: number) {
  return challenges.find((challenge) => challenge.cents === cents) ?? null
}

export type DefendPurchaseLike = {
  title: string
  titles?: string[]
  players?: readonly string[]
  cardPlayers?: Array<{ title: string; players?: readonly string[] }>
}

export function purchaseTitles(purchase: DefendPurchaseLike) {
  return purchase.titles && purchase.titles.length > 1 ? purchase.titles : [purchase.title]
}

function excludedFromDefend(title: string, current: boolean) {
  if (title === TOGETHER_TITLE) return true
  // En cours : Asie / Retour lobby trop tard pour être défendus (et non facturés).
  if (current && (title === ASIA_TITLE || title === LOBBY_TITLE)) return true
  return false
}

function defendCards(purchase: DefendPurchaseLike, current: boolean) {
  const selected = purchaseTitles(purchase).filter((title) => !excludedFromDefend(title, current))
  if (selected.length === 0) return null
  return selected.map((title) => {
    const fromCard = purchase.cardPlayers?.find((item) => item.title === title)?.players
    if (fromCard && fromCard.length > 0) return { title, players: fromCard }
    if (selected.length === 1 && challengeChoosesPlayer(title) && purchase.players && purchase.players.length > 0) {
      return { title, players: purchase.players }
    }
    return { title, players: [] as string[] }
  })
}

/** Titres affichés / facturés pour une défense. */
export function defendListedTitles(purchase: DefendPurchaseLike, current: boolean) {
  return purchaseTitles(purchase).filter((title) => !excludedFromDefend(title, current))
}

/** Base jetons à multiplier (hors cartes non défendables). */
export function defendBaseJetons(purchase: DefendPurchaseLike, current: boolean) {
  const cards = defendCards(purchase, current)
  if (!cards || cards.length === 0) return null
  const total = purchaseJetons(cards)
  return total > 0 ? total : null
}

export function defendMultiplier(current: boolean) {
  return current ? 2 : 3
}

export function canDefendPurchase(purchase: DefendPurchaseLike, current: boolean) {
  return defendBaseJetons(purchase, current) != null
}

export function defendCostJetons(purchase: DefendPurchaseLike, current: boolean) {
  const base = defendBaseJetons(purchase, current)
  if (base == null) return null
  return base * defendMultiplier(current)
}
