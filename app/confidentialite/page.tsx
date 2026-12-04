import type { Metadata } from "next"
import { LegalPage, Missing } from "@/components/legal-page"
import { legalInfo } from "@/config/legal"

export const metadata: Metadata = { title: "Politique de confidentialité" }

export default function PrivacyPage() {
  return (
    <LegalPage title="CONFIDENTIALITÉ">
      <p>
        Responsable : <Missing value={legalInfo.publisherName} fallback="Non renseigné" />. Contact :{" "}
        <Missing value={legalInfo.contactEmail} fallback="non renseigné" />.
      </p>
      <p>
        Le site publie un pseudo choisi par le donateur, le montant confirmé et la date du don. Il
        ne publie ni nom civil, ni adresse e-mail, ni coordonnées bancaires, ni clé privée.
      </p>
      <p>
        Les jetons crédités sur le site sont attribués à titre gracieux. Ils ne constituent pas un
        achat ni un droit exigible. L’attribution dépend notamment des informations fournies
        (pseudo saisi) et de la disponibilité technique des services utilisés.
      </p>
      <p>
        Le paiement par carte est confié à Stripe Checkout. Les numéros de carte sont saisis sur le
        domaine de Stripe, pas sur ce site. Un identifiant client Stripe peut être conservé côté
        serveur uniquement pour regrouper les dons d’une même personne identifiée.
      </p>
      <p>
        Le site ne dépose pas de cookie de mesure d’audience. Stripe peut déposer des cookies sur
        son propre domaine pendant le paiement.
      </p>
      <p>
        Les données du classement sont conservées le temps de l’événement. Une demande d’accès, de
        rectification ou de suppression peut être envoyée à l’adresse de contact lorsqu’elle est
        publiée, sous réserve des obligations légales.
      </p>
      <p>Les cryptomonnaies éventuelles sont envoyées directement vers une adresse publique. Le site ne reçoit aucune phrase de récupération.</p>
    </LegalPage>
  )
}
