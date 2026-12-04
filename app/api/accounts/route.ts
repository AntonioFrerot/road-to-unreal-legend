import { connection, NextResponse } from "next/server"
import { createAccount, updateEmail, updatePassword } from "@/lib/accounts"
import { allowRequest, clientKey, tooManyRequests } from "@/lib/rate-limit"
import { botTrapFailed, forbidCrossOrigin, readJsonObject, sameOrigin } from "@/lib/request-guard"
import { clearSession, readSession, withSession } from "@/lib/session"

export async function POST(request: Request) {
  await connection()
  if (!sameOrigin(request)) return forbidCrossOrigin()

  const ip = clientKey(request)
  if (!allowRequest(`signup-burst:${ip}`, 2, 20_000)) {
    return tooManyRequests("Patientez quelques secondes avant de créer un autre compte.", 20)
  }
  if (!allowRequest(`signup-hour:${ip}`, 5, 3_600_000)) {
    return tooManyRequests("Trop de créations de comptes depuis cette adresse. Réessayez plus tard.", 3_600)
  }
  if (!allowRequest(`signup-day:${ip}`, 12, 86_400_000)) {
    return tooManyRequests("Limite quotidienne de création de comptes atteinte.", 86_400)
  }

  const body = await readJsonObject(request, 4_000)
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status })
  if (botTrapFailed(body.value)) {
    // Réponse neutre pour ne pas aider les bots à calibrer.
    return NextResponse.json({ error: "La création du compte a échoué. Réessayez." }, { status: 400 })
  }

  try {
    const result = await createAccount({ pseudo: body.value.pseudo, password: body.value.password })
    if (!result.ok) {
      const status = result.error.includes("déjà utilisé") ? 409 : 400
      return NextResponse.json({ error: result.error }, { status })
    }
    return withSession(NextResponse.json({ account: result.account }), result.sessionToken)
  } catch {
    return NextResponse.json({ error: "La création du compte a échoué. Réessayez." }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  await connection()
  if (!sameOrigin(request)) return forbidCrossOrigin()
  if (!allowRequest(`profile:${clientKey(request)}`, 12, 60_000)) {
    return tooManyRequests()
  }

  const body = await readJsonObject(request, 4_000)
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status })
  const input = body.value
  const token = readSession(request)
  if (typeof input.pseudo === "string") {
    return NextResponse.json({ error: "Le pseudo ne peut pas être modifié." }, { status: 400 })
  }
  const result =
    typeof input.email === "string"
      ? await updateEmail(token, input.email)
      : await updatePassword(token, input.currentPassword, input.password)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  return NextResponse.json({ account: result.account })
}

export async function DELETE(request: Request) {
  await connection()
  if (!sameOrigin(request)) return forbidCrossOrigin()
  return clearSession(NextResponse.json({ ok: true }))
}
