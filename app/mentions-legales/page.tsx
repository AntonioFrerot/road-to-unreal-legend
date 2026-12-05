import type { Metadata } from "next"
import { LegalPage } from "@/components/legal-page"

export const metadata: Metadata = { title: "Mentions légales" }

export default function LegalNoticePage() {
  return (
    <LegalPage title="MENTIONS LÉGALES">
      <p>
        Road to Unreal Legend est un événement communautaire. Fortnite, Unreal, Twitch et les autres
        marques éventuellement citées sur ce site appartiennent à leurs titulaires respectifs.
      </p>
      <p>
        Les éléments graphiques du site sont originaux. Ils ne reprennent pas les visuels officiels
        du rang Unreal.
      </p>
      <p>
        Les contributions financières présentées sur le site sont des dons. Les jetons affichés dans
        les comptes utilisateurs sont accordés à titre gracieux par l’organisateur et ne constituent
        pas un achat de service.
      </p>
      <p>
        Sauf obligation légale impérative, l’organisateur ne garantit pas l’attribution automatique
        ou immédiate des jetons en cas d’erreur de pseudo, d’anonymat ou d’incident technique.
      </p>
    </LegalPage>
  )
}
