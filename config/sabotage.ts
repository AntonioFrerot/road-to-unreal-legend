export type SabotageTier = {
  id: string
  /** Montant minimum en centimes d'euro. */
  minAmountCents: number
  title: string
  consequence: string
}

/**
 * Barème vide tant que les règles ne sont pas arrêtées.
 * Ajouter des paliers ici pour les afficher sur la page des dons.
 *
 * Exemple :
 * { id: "lobby", minAmountCents: 1000, title: "Retour lobby", consequence: "Les joueurs retournent au lobby." }
 */
export const sabotageTiers: SabotageTier[] = []
