import { connection, NextResponse } from "next/server"
import { buyCard, listEventBoards, listPurchases } from "@/lib/accounts"
import { allowRequest, clientKey, tooManyRequests } from "@/lib/rate-limit"
import { forbidCrossOrigin, sameOrigin } from "@/lib/request-guard"
import { readSession } from "@/lib/session"
import { syncBalances } from "@/lib/sync-balance"

export async function GET() {
  await connection()
  await syncBalances()
  const boards = await listEventBoards()
  const purchases = await listPurchases()
  return NextResponse.json({ ...boards, purchases }, { headers: { "Cache-Control": "no-store" } })
}

export async function POST(request: Request) {
  await connection()
  if (!sameOrigin(request)) return forbidCrossOrigin()
  if (!allowRequest(`buy:${clientKey(request)}`, 12, 60_000)) return tooManyRequests()

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "L’achat a échoué. Réessayez." }, { status: 400 })
  }
  const record = body && typeof body === "object" ? (body as { cards?: unknown }) : {}
  const result = await buyCard(readSession(request), record.cards)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  return NextResponse.json({ account: result.account })
}
