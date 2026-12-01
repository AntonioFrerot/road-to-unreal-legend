import { connection } from "next/server"
import { cryptoAssets } from "@/config/crypto"
import { links } from "@/config/links"
import { isReceivingAddress } from "@/lib/crypto"
import { safeHttpsUrl } from "@/lib/url"

export type PublicAsset = {
  id: string
  symbol: string
  name: string
  network: string
  address: string
  ready: boolean
}

export type PaymentDesk = {
  paypalUrl: string | null
  streamlabsUrl: string | null
  streamelementsUrl: string | null
  stripeReady: boolean
  webhookReady: boolean
  publishableKey: string | null
  assets: PublicAsset[]
}

export async function loadPaymentDesk(): Promise<PaymentDesk> {
  await connection()
  const publishable = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() ?? ""
  const secret = Boolean(process.env.STRIPE_SECRET_KEY?.trim())
  const webhookReady = Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim())
  const stripeReady = secret && publishable.startsWith("pk_")

  return {
    paypalUrl: safeHttpsUrl(links.paypal),
    streamlabsUrl: safeHttpsUrl(links.streamlabs),
    streamelementsUrl: safeHttpsUrl(links.streamelements),
    stripeReady,
    webhookReady,
    publishableKey: stripeReady ? publishable : null,
    assets: cryptoAssets.map((asset) => {
      const address = asset.address.trim()
      const network = asset.network.trim()
      const ready = network.length > 0 && isReceivingAddress(address)
      return {
        id: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        network: ready ? network : "",
        address: ready ? address : "",
        ready,
      }
    }),
  }
}
