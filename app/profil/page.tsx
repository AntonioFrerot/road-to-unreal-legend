import type { Metadata } from "next"
import { ProfilePanel } from "@/components/profile-panel"

export const metadata: Metadata = {
  title: "Mon profil",
  description: "Photo, e-mail, mot de passe et solde.",
}

export default function ProfilePage() {
  return (
    <article className="pt-28 pb-24">
      <ProfilePanel />
    </article>
  )
}
