import { connection, NextResponse } from "next/server"
import { adjustJetons } from "@/lib/accounts"
import { allowRequest, clientKey, tooManyRequests } from "@/lib/rate-limit"
import { forbidCrossOrigin, sameOrigin } from "@/lib/request-guard"
import { readSession } from "@/lib/session"

export async function POST(request: Request) {
  await connection()
  if (!sameOrigin(request)) return forbidCrossOrigin()
  if (!allowRequest(`admin-balance:${clientKey(request)}`, 20, 60_000)) return tooManyRequests()

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "L’opération a échoué. Réessayez." }, { status: 400 })
  }
  const record = body && typeof body === "object" ? (body as { pseudo?: unknown; amount?: unknown; direction?: unknown }) : {}
  const result = await adjustJetons(readSession(request), record.pseudo, record.amount, record.direction)
  if (!result.ok) {
    const status = result.error === "Cette action est réservée." ? 403 : 400
    return NextResponse.json({ error: result.error }, { status })
  }
  return NextResponse.json({ pseudo: result.pseudo, balanceCents: result.balanceCents })
}
