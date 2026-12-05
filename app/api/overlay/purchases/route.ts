import { connection, NextResponse } from "next/server"
import { listOverlayPurchaseAlerts } from "@/lib/accounts"
import { allowRequest, clientKey, tooManyRequests } from "@/lib/rate-limit"

function overlaySecret() {
  return process.env.OVERLAY_SECRET?.trim() || ""
}

function authorized(request: Request) {
  const secret = overlaySecret()
  if (!secret || secret.length < 16) return false
  const url = new URL(request.url)
  const fromQuery = url.searchParams.get("key")?.trim() ?? ""
  const fromHeader = request.headers.get("x-overlay-key")?.trim() ?? ""
  return fromQuery === secret || fromHeader === secret
}

export async function GET(request: Request) {
  await connection()
  if (!authorized(request)) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 401, headers: { "Cache-Control": "no-store" } })
  }
  if (!allowRequest(`overlay:${clientKey(request)}`, 90, 60_000)) return tooManyRequests()

  const cursor = new URL(request.url).searchParams.get("cursor")?.trim() || null
  const feed = await listOverlayPurchaseAlerts(cursor)
  return NextResponse.json(feed, { headers: { "Cache-Control": "no-store" } })
}
