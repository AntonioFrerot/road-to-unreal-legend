import { connection, NextResponse } from "next/server"
import { accountHistory } from "@/lib/accounts"
import { readSession } from "@/lib/session"

export async function GET(request: Request) {
  await connection()
  const history = await accountHistory(readSession(request))
  if (!history) return NextResponse.json({ error: "Connectez-vous pour voir votre historique." }, { status: 401 })
  return NextResponse.json({ history }, { headers: { "Cache-Control": "no-store" } })
}
