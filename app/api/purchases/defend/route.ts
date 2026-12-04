import { connection, NextResponse } from "next/server"
import { defendPurchase } from "@/lib/accounts"
import { allowRequest, clientKey } from "@/lib/rate-limit"
import { readSession } from "@/lib/session"

export async function POST(request: Request) {
  await connection()
  if (!allowRequest(`defend:${clientKey(request)}`, 12, 60_000)) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez dans une minute." }, { status: 429 })
  }
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "La défense a échoué. Réessayez." }, { status: 400 })
  }
  const id = body && typeof body === "object" && typeof (body as { id?: unknown }).id === "string" ? (body as { id: string }).id : ""
  const result = await defendPurchase(readSession(request), id)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  return NextResponse.json({ account: result.account })
}
