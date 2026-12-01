import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { connection } from "next/server"
import { Container } from "@/components/ui"
import { getStripe } from "@/lib/stripe-server"
import { formatEuro } from "@/lib/text"

export const metadata: Metadata = {
  title: "Retour de paiement",
  robots: { index: false, follow: false },
}

export default function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>
}) {
  return (
    <article className="pt-32 pb-24">
      <Container className="max-w-2xl">
        <Suspense fallback={<p className="text-white/60">Vérification du paiement…</p>}>
          <Result searchParams={searchParams} />
        </Suspense>
      </Container>
    </article>
  )
}

async function Result({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  await connection()
  const params = await searchParams
  const sessionId = params.session_id
  const webhookReady = Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim())

  let title = "Paiement non publié"
  let body =
    "Aucun paiement n’est ajouté au classement depuis cette page. Seul le webhook signé peut confirmer un don."

  if (sessionId && /^cs_[a-zA-Z0-9_]+$/.test(sessionId)) {
    const stripe = getStripe()
    if (!stripe) {
      body = "Le paiement par carte n’est pas configuré sur ce site."
    } else {
      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId)
        if (session.payment_status === "paid" && session.amount_total) {
          title = "Paiement reçu par Stripe"
          body = `Stripe indique ${formatEuro(session.amount_total)}. Ce montant sera publié au classement uniquement après vérification du webhook, afin d’éviter tout doublon.`
        } else {
          title = "Paiement non reçu"
          body = "Stripe n’indique pas encore un paiement reçu. Rien n’a été ajouté au classement."
        }
      } catch {
        title = "Session introuvable"
        body =
          "Cette session n’a pas pu être vérifiée. Rien n’est ajouté au classement sans confirmation du webhook."
      }
    }
  }

  return (
    <>
      <p className="text-xs tracking-[0.22em] text-electric uppercase">Stripe</p>
      <h1 className="font-display mt-3 text-5xl tracking-[0.04em] sm:text-6xl">{title}</h1>
      <p className="mt-5 leading-7 text-white/72">{body}</p>
      {!webhookReady ? (
        <p className="mt-4 text-sm text-electric">
          Le webhook n’est pas configuré : le classement ne peut pas encore se mettre à jour
          automatiquement.
        </p>
      ) : null}
      <Link href="/dons" className="btn btn-primary mt-8">
        Retour aux dons
      </Link>
    </>
  )
}
