import { connection, NextResponse } from "next/server"
import { accountFromSession } from "@/lib/accounts"
import { readSession } from "@/lib/session"
import { syncBalances } from "@/lib/sync-balance"

export async function GET(request: Request) {
  await connection()
  await syncBalances()
  const account = await accountFromSession(readSession(request))
  return NextResponse.json({ account }, { headers: { "Cache-Control": "no-store" } })
}
