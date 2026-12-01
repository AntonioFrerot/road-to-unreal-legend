import Stripe from "stripe"

let stripe: Stripe | null = null

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim()
  if (!key) return null
  if (!stripe) stripe = new Stripe(key)
  return stripe
}

export function siteOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (configured) {
    const url = new URL(configured)
    return url.origin
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  const proto = request.headers.get("x-forwarded-proto") ?? "http"
  if (!host || host.length > 255) throw new Error("Hôte introuvable")
  return `${proto}://${host}`
}
