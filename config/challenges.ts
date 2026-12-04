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

const sharedCards = new Set<string>([
  "Une game en serveur Asie",
  "Jouer une game avec nous",
  "Retour lobby",
])

export function challengeChoosesPlayer(title: string) {
  return !sharedCards.has(title)
}

export function challengeStandsAlone(title: string) {
  return title === "Retour lobby"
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
