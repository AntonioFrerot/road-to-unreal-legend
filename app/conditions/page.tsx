import type { Metadata } from "next"
import { LegalPage } from "@/components/legal-page"

export const metadata: Metadata = { title: "Conditions relatives aux contributions" }

export default function ContributionTermsPage() {
  return (
    <LegalPage title="CONTRIBUTIONS">
      <p>
        Une contribution est volontaire. Elle est faite à titre de don à l’événement Road to Unreal
        Legend. Elle n’achète aucun bien, aucun grade Fortnite et aucun avantage auprès d’Epic Games.
      </p>
      <p>
        Le site peut offrir des jetons en remerciement des dons confirmés. Ces jetons constituent un
        avantage gracieux offert par l’organisateur, et non une contrepartie contractuelle du don.
      </p>
      <p>
        Le donateur doit saisir son pseudo de compte exactement comme sur le site pour faciliter
        l’attribution des jetons. En cas d’erreur de pseudo, d’anonymat, d’indisponibilité technique
        d’un prestataire, d’échec réseau ou d’impossibilité de rapprochement fiable, l’attribution
        de jetons peut échouer, être retardée ou partielle.
      </p>
      <p>
        Le paiement n’est pris en compte qu’après confirmation technique côté serveur. L’arrivée sur
        une page de retour, à elle seule, ne suffit pas à valider un don.
      </p>
      <p>
        Les jetons n’ont pas de valeur monétaire, ne sont pas échangeables contre de l’argent, et ne
        constituent pas un droit de créance envers l’organisateur. Sauf faute lourde ou obligation
        légale impérative, l’organisateur n’est pas responsable de l’absence de crédit de jetons ou
        d’un crédit incomplet.
      </p>
      <p>
        Un transfert en cryptomonnaie est irréversible. L’envoyeur doit vérifier l’adresse et le
        réseau affichés. Le site ne demande jamais de clé privée ni de phrase de récupération.
      </p>
      <p>
        Sauf obligation légale, les contributions ne sont pas remboursées. L’organisateur peut
        refuser un pseudo illisible, trompeur ou contraire aux présentes conditions.
      </p>
    </LegalPage>
  )
}
