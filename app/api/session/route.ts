import { connection, NextResponse } from "next/server"
import { accountFromSession, getWheelEnabled } from "@/lib/accounts"
import { readSession } from "@/lib/session"
import { syncBalances } from "@/lib/sync-balance"

export async function GET(request: Request) {
  await connection()
  await syncBalances()
  const [account, wheelEnabled] = await Promise.all([accountFromSession(readSession(request)), getWheelEnabled()])
  return NextResponse.json({ account, wheelEnabled }, { headers: { "Cache-Control": "no-store" } })
}
