import { connection, NextResponse } from "next/server"
import { loginAccount } from "@/lib/accounts"
import { allowRequest, clientKey, tooManyRequests } from "@/lib/rate-limit"
import { botTrapFailed, forbidCrossOrigin, readJsonObject, sameOrigin } from "@/lib/request-guard"
import { withSession } from "@/lib/session"

export async function POST(request: Request) {
  await connection()
  if (!sameOrigin(request)) return forbidCrossOrigin()

  const ip = clientKey(request)
  if (!allowRequest(`login-burst:${ip}`, 5, 60_000)) {
    return tooManyRequests("Trop de tentatives de connexion. Réessayez dans une minute.", 60)
  }
  if (!allowRequest(`login-hour:${ip}`, 30, 3_600_000)) {
    return tooManyRequests("Trop de tentatives de connexion. Réessayez plus tard.", 3_600)
  }

  const body = await readJsonObject(request, 4_000)
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status })
  if (botTrapFailed(body.value, { minMs: 800 })) {
    return NextResponse.json({ error: "Pseudo ou mot de passe incorrect." }, { status: 400 })
  }

  const result = await loginAccount({ pseudo: body.value.pseudo, password: body.value.password })
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  return withSession(NextResponse.json({ account: result.account }), result.sessionToken)
}
