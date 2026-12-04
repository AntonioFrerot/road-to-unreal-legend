import { connection, NextResponse } from "next/server"
import { loginAccount } from "@/lib/accounts"
import { allowRequest, clientKey } from "@/lib/rate-limit"
import { withSession } from "@/lib/session"

export async function POST(request: Request) {
  await connection()
  if (!allowRequest(`login:${clientKey(request)}`, 8, 60_000)) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez dans une minute." }, { status: 429 })
  }
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "La connexion a échoué. Réessayez." }, { status: 400 })
  }
  const input = body && typeof body === "object" ? (body as Record<string, unknown>) : {}
  const result = await loginAccount({ pseudo: input.pseudo, password: input.password })
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  return withSession(NextResponse.json({ account: result.account }), result.sessionToken)
}
