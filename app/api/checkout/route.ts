import { NextResponse } from "next/server"
import { allowRequest, clientKey } from "@/lib/rate-limit"
import { getStripe, siteOrigin } from "@/lib/stripe-server"
import { sanitizeDisplayName } from "@/lib/text"

export async function POST(request: Request) {
  if (!allowRequest(`checkout:${clientKey(request)}`)) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez dans une minute." },
      { status: 429 },
    )
  }

  const originHeader = request.headers.get("origin")
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  if (originHeader && host) {
    try {
      if (new URL(originHeader).host !== host) {
        return NextResponse.json({ error: "Origine refusée." }, { status: 403 })
      }
    } catch {
      return NextResponse.json({ error: "Origine refusée." }, { status: 403 })
    }
  }

  const stripe = getStripe()
  const publishable = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() ?? ""
  if (!stripe || !publishable.startsWith("pk_")) {
    return NextResponse.json(
      { error: "Le paiement par carte n’est pas encore disponible." },
      { status: 503 },
    )
  }

  let payload: unknown
  try {
    const text = await request.text()
    if (text.length > 2000) {
      return NextResponse.json({ error: "Requête trop volumineuse." }, { status: 400 })
    }
    payload = JSON.parse(text)
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 })
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 })
  }

  const body = payload as Record<string, unknown>
  const amount = body.amountCents
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 100 || amount > 1_000_000) {
    return NextResponse.json(
      { error: "Le montant doit être compris entre 1 € et 10 000 €." },
      { status: 400 },
    )
  }

  const anonymous = body.anonymous === true
  const displayName = anonymous ? "" : (sanitizeDisplayName(body.displayName) ?? "")

  let origin: string
  try {
    origin = siteOrigin(request)
  } catch {
    return NextResponse.json({ error: "Adresse du site introuvable." }, { status: 500 })
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: "fr",
      submit_type: "donate",
      customer_creation: "always",
      success_url: `${origin}/dons/confirmation?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/dons?annule=1`,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: amount,
            product_data: {
              name: "Contribution — Road to Unreal Legend",
              description: "Contribution volontaire à l’événement communautaire.",
            },
          },
        },
      ],
      metadata: {
        anonymous: anonymous ? "1" : "0",
        displayName,
      },
      payment_intent_data: {
        metadata: {
          anonymous: anonymous ? "1" : "0",
          displayName,
        },
      },
    })

    if (!session.url) {
      return NextResponse.json(
        { error: "La session de paiement n’a pas pu être créée." },
        { status: 502 },
      )
    }

    return NextResponse.json({ url: session.url })
  } catch {
    return NextResponse.json(
      { error: "Stripe n’a pas pu ouvrir le paiement." },
      { status: 502 },
    )
  }
}
