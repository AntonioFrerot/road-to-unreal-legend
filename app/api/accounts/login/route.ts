import { connection, NextResponse } from "next/server"
import { loginAccount } from "@/lib/accounts"
import { allowRequest, clientKey, tooManyRequests } from "@/lib/rate-limit"
import { botTrapFailed, forbidCrossOrigin, readJsonObject, sameOrigin } from "@/lib/request-guard"
import { withSession } from "@/lib/session"

export async function POST(request: Request) {
  await connection()
  if (!sameOrigin(request)) return forbidCrossOrigin()

  const ip = clientKey(request)
  if (!allowRequest(`login-burst:${ip}`, 12, 60_000)) {
    return tooManyRequests("Trop de tentatives de connexion. Réessayez dans une minute.", 60)
  }
  if (!allowRequest(`login-hour:${ip}`, 30, 3_600_000)) {
    return tooManyRequests("Trop de tentatives de connexion. Réessayez plus tard.", 3_600)
  }

  const body = await readJsonObject(request, 4_000)
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status })
  // Délai minimal nul : l’autofill navigateur soumet souvent trop vite sinon.
  if (botTrapFailed(body.value, { minMs: 0 })) {
    return NextResponse.json({ error: "Pseudo ou mot de passe incorrect." }, { status: 400 })
  }

  try {
    const result = await loginAccount({ pseudo: body.value.pseudo, password: body.value.password })
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
    return withSession(NextResponse.json({ account: result.account }), result.sessionToken)
  } catch {
    return NextResponse.json({ error: "La connexion a échoué. Réessayez." }, { status: 500 })
  }
}
