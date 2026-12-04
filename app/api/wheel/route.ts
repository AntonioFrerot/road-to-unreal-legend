import { connection, NextResponse } from "next/server"
import { spinWheel } from "@/lib/accounts"
import { allowRequest, clientKey, tooManyRequests } from "@/lib/rate-limit"
import { forbidCrossOrigin, sameOrigin } from "@/lib/request-guard"
import { readSession } from "@/lib/session"
import { syncBalances } from "@/lib/sync-balance"

export async function POST(request: Request) {
  await connection()
  if (!sameOrigin(request)) return forbidCrossOrigin()
  if (!allowRequest(`wheel:${clientKey(request)}`, 8, 60_000)) {
    return tooManyRequests("Trop de tours. Réessayez dans une minute.")
  }
  await syncBalances()
  const result = await spinWheel(readSession(request))
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  return NextResponse.json({ index: result.index, jetons: result.jetons, account: result.account })
}
