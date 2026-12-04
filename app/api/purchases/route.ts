import { connection, NextResponse } from "next/server"
import { buyCard, listPurchases } from "@/lib/accounts"
import { allowRequest, clientKey } from "@/lib/rate-limit"
import { readSession } from "@/lib/session"
import { syncBalances } from "@/lib/sync-balance"

export async function GET() {
  await connection()
  await syncBalances()
  const purchases = await listPurchases()
  return NextResponse.json({ purchases }, { headers: { "Cache-Control": "no-store" } })
}

export async function POST(request: Request) {
  await connection()
  if (!allowRequest(`buy:${clientKey(request)}`, 12, 60_000)) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez dans une minute." }, { status: 429 })
  }
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "L’achat a échoué. Réessayez." }, { status: 400 })
  }
  const title = body && typeof body === "object" && typeof (body as { title?: unknown }).title === "string" ? (body as { title: string }).title : ""
  const players = body && typeof body === "object" ? (body as { players?: unknown }).players : undefined
  const result = await buyCard(readSession(request), title, players)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  return NextResponse.json({ account: result.account })
}
