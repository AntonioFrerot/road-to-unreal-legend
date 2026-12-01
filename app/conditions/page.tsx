import type { Metadata } from "next"
import { LegalPage } from "@/components/legal-page"

export const metadata: Metadata = { title: "Conditions relatives aux contributions" }

export default function ContributionTermsPage() {
  return (
    <LegalPage title="CONTRIBUTIONS">
      <p>
        Une contribution est volontaire. Elle n’achète aucun bien, aucun grade Fortnite et aucun
        avantage auprès d’Epic Games.
      </p>
      <p>
        Les règles de sabotage ne sont pas encore fixées. Tant qu’elles ne sont pas annoncées sur
        le site, un don ne déclenche aucune action automatique sur le live.
      </p>
      <p>
        Seul un paiement vérifié par le serveur est inscrit au classement. L’arrivée sur une page
        de retour ne suffit pas. Les dons d’une même personne ne sont additionnés que si elle peut
        être reconnue de façon fiable et qu’elle n’a pas choisi l’anonymat.
      </p>
      <p>
        Un transfert en cryptomonnaie est irréversible. L’envoyeur doit contrôler l’adresse et le
        réseau affichés. Le site ne demande jamais de clé privée ni de phrase de récupération.
      </p>
      <p>
        Sauf obligation légale, les contributions ne sont pas remboursées. L’organisateur peut
        refuser un pseudo illisible ou trompeur. Ces conditions sont à relire avant l’ouverture des
        paiements.
      </p>
    </LegalPage>
  )
}
