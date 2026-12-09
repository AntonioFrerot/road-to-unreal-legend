import { connection, NextResponse } from "next/server"
import { setObsOverlayEnabled } from "@/lib/accounts"
import { allowRequest, clientKey, tooManyRequests } from "@/lib/rate-limit"
import { forbidCrossOrigin, sameOrigin } from "@/lib/request-guard"
import { readSession } from "@/lib/session"

export async function POST(request: Request) {
  await connection()
  if (!sameOrigin(request)) return forbidCrossOrigin()
  if (!allowRequest(`admin-overlay:${clientKey(request)}`, 20, 60_000)) return tooManyRequests()

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "L’opération a échoué. Réessayez." }, { status: 400 })
  }
  const enabled = body && typeof body === "object" ? (body as { enabled?: unknown }).enabled : undefined
  if (typeof enabled !== "boolean") {
    return NextResponse.json({ error: "Indiquez si l’overlay OBS doit être activé." }, { status: 400 })
  }
  const result = await setObsOverlayEnabled(readSession(request), enabled)
  if (!result.ok) {
    const status = result.error === "Cette action est réservée." ? 403 : 400
    return NextResponse.json({ error: result.error }, { status })
  }
  return NextResponse.json({ obsOverlayEnabled: result.obsOverlayEnabled })
}
