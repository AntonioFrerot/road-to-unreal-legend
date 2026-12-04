import { connection, NextResponse } from "next/server"
import { createAccount, updateEmail, updatePassword, updatePseudo } from "@/lib/accounts"
import { allowRequest, clientKey } from "@/lib/rate-limit"
import { clearSession, readSession, withSession } from "@/lib/session"

export async function POST(request: Request) {
  await connection()
  if (!allowRequest(`account:${clientKey(request)}`, 8, 60_000)) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez dans une minute." }, { status: 429 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "La création du compte a échoué. Réessayez." }, { status: 400 })
  }

  const input = body && typeof body === "object" ? (body as Record<string, unknown>) : {}
  const result = await createAccount({ pseudo: input.pseudo, password: input.password })
  if (!result.ok) {
    const status = result.error.includes("déjà utilisé") ? 409 : 400
    return NextResponse.json({ error: result.error }, { status })
  }
  return withSession(NextResponse.json({ account: result.account }), result.sessionToken)
}

export async function PATCH(request: Request) {
  await connection()
  if (!allowRequest(`profile:${clientKey(request)}`, 12, 60_000)) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez dans une minute." }, { status: 429 })
  }
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "La modification a échoué. Réessayez." }, { status: 400 })
  }
  const input = body && typeof body === "object" ? (body as Record<string, unknown>) : {}
  const token = readSession(request)
  const result =
    typeof input.email === "string"
      ? await updateEmail(token, input.email)
      : typeof input.pseudo === "string"
        ? await updatePseudo(token, input.pseudo)
        : await updatePassword(token, input.currentPassword, input.password)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  return NextResponse.json({ account: result.account })
}

export async function DELETE() {
  await connection()
  return clearSession(NextResponse.json({ ok: true }))
}
