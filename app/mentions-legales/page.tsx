import type { Metadata } from "next"
import { LegalPage, Missing } from "@/components/legal-page"
import { legalInfo } from "@/config/legal"

export const metadata: Metadata = { title: "Mentions légales" }

export default function LegalNoticePage() {
  return (
    <LegalPage title="MENTIONS LÉGALES">
      <p>
        Éditeur : <Missing value={legalInfo.publisherName} fallback="Non renseigné" />.
      </p>
      <p>
        Contact : <Missing value={legalInfo.contactEmail} fallback="Non renseigné" />.
      </p>
      <p>
        Hébergeur : <Missing value={legalInfo.hostName} fallback="Non renseigné" />.{" "}
        <Missing value={legalInfo.hostAddress} fallback="" />
      </p>
      <p>
        Road to Unreal Legend est un événement communautaire indépendant. Il n’est ni organisé, ni
        sponsorisé, ni approuvé par Epic Games. Fortnite et Unreal sont des marques de leurs
        titulaires. Twitch, PayPal, Stripe, Apple, Google, Streamlabs et StreamElements
        restent les marques de leurs sociétés respectives.
      </p>
      <p>
        Les éléments graphiques du site sont originaux. Ils ne reprennent pas les visuels officiels
        du rang Unreal.
      </p>
      <p>Ces mentions doivent être complétées par l’organisateur avant l’ouverture publique des dons.</p>
    </LegalPage>
  )
}
