import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { recordDonation } from "@/lib/ledger"
import { getStripe } from "@/lib/stripe-server"
import { sanitizeDisplayName } from "@/lib/text"

export async function POST(request: Request) {
  const stripe = getStripe()
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim()
  if (!stripe || !secret) {
    return NextResponse.json({ error: "Webhook non configuré." }, { status: 500 })
  }

  const signature = request.headers.get("stripe-signature")
  if (!signature) {
    return NextResponse.json({ error: "Signature manquante." }, { status: 400 })
  }

  const body = await request.text()
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret)
  } catch {
    return NextResponse.json({ error: "Signature invalide." }, { status: 400 })
  }

  if (
    event.type !== "checkout.session.completed" &&
    event.type !== "checkout.session.async_payment_succeeded"
  ) {
    return NextResponse.json({ received: true })
  }

  const session = event.data.object
  if (session.payment_status !== "paid" || session.currency !== "eur" || session.amount_total == null) {
    return NextResponse.json({ received: true })
  }
  if (!Number.isInteger(session.amount_total) || session.amount_total < 1 || session.amount_total > 100_000_000) {
    return NextResponse.json({ received: true })
  }

  const paymentIntent = typeof session.payment_intent === "string" ? session.payment_intent : null
  const donationId = paymentIntent ?? session.id
  if (!/^[a-zA-Z0-9_-]{4,120}$/.test(donationId)) {
    return NextResponse.json({ error: "Identifiant de paiement inattendu." }, { status: 500 })
  }

  const anonymous = session.metadata?.anonymous === "1"
  const customerId =
    typeof session.customer === "string" ? session.customer : session.customer?.id ?? null
  const donorKey = customerId && /^cus_[A-Za-z0-9]+$/.test(customerId) ? `stripe:${customerId}` : null

  try {
    await recordDonation({
      eventId: `evt:${event.id}`,
      aliases: [`ses:${session.id}`, `pay:${donationId}`],
      donation: {
        id: donationId,
        amountCents: session.amount_total,
        currency: "eur",
        provider: "stripe",
        donorKey,
        displayName: anonymous ? null : sanitizeDisplayName(session.metadata?.displayName),
        anonymous,
        createdAt: new Date(session.created * 1000).toISOString(),
      },
    })
  } catch {
    console.error(`Enregistrement du don impossible (${event.id})`)
    return NextResponse.json({ error: "Enregistrement impossible." }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
