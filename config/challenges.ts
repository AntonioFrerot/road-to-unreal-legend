export const challenges = [
  { cents: 299, title: "Une game en serveur Asie", look: "asia", place: "gallery" },
  { cents: 99, title: "Une game sans chaise", look: "chair", place: "gallery" },
  { cents: 799, title: "Une game les yeux bandés", look: "blind", place: "gallery" },
  { cents: 399, title: "Une game en 30 fps", look: "fps", place: "gallery" },
  { cents: 199, title: "Une game où on a le droit qu’aux armes légendaires", look: "legend", place: "gallery" },
  { cents: 599, title: "Une game sans arme (shield, etc. autorisés)", look: "shield", place: "gallery" },
  { cents: 699, title: "Une game à la pioche (rien dans l’inventaire)", look: "pick", place: "gallery" },
  { cents: 499, title: "Jouer une game avec nous", look: "together", place: "center" },
  { cents: 999, title: "Retour lobby", look: "lobby", place: "rare" },
] as const

export function challengeForAmount(cents: number) {
  return challenges.find((challenge) => challenge.cents === cents) ?? null
}
