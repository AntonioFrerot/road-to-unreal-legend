import { connection, NextResponse } from "next/server"
import { spinWheel } from "@/lib/accounts"
import { allowRequest, clientKey } from "@/lib/rate-limit"
import { readSession } from "@/lib/session"
import { syncBalances } from "@/lib/sync-balance"

export async function POST(request: Request) {
  await connection()
  if (!allowRequest(`wheel:${clientKey(request)}`, 12, 60_000)) {
    return NextResponse.json({ error: "Trop de tours. Réessayez dans une minute." }, { status: 429 })
  }
  await syncBalances()
  const result = await spinWheel(readSession(request))
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  return NextResponse.json({ index: result.index, jetons: result.jetons, account: result.account })
}
