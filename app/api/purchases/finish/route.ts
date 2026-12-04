import { connection, NextResponse } from "next/server"
import { finishPurchase } from "@/lib/accounts"
import { allowRequest, clientKey } from "@/lib/rate-limit"
import { readSession } from "@/lib/session"

export async function POST(request: Request) {
  await connection()
  if (!allowRequest(`finish:${clientKey(request)}`, 12, 60_000)) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez dans une minute." }, { status: 429 })
  }
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "La clôture a échoué. Réessayez." }, { status: 400 })
  }
  const id = body && typeof body === "object" && typeof (body as { id?: unknown }).id === "string" ? (body as { id: string }).id : ""
  const result = await finishPurchase(readSession(request), id)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  return NextResponse.json({ ok: true })
}
