import { connection, NextResponse } from "next/server"
import { saveAvatar } from "@/lib/accounts"
import { allowRequest, clientKey, tooManyRequests } from "@/lib/rate-limit"
import { forbidCrossOrigin, sameOrigin } from "@/lib/request-guard"
import { readSession } from "@/lib/session"

export async function POST(request: Request) {
  await connection()
  if (!sameOrigin(request)) return forbidCrossOrigin()
  if (!allowRequest(`avatar:${clientKey(request)}`, 4, 60_000)) return tooManyRequests()

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return NextResponse.json({ error: "La photo n’a pas pu être enregistrée." }, { status: 400 })
  }
  const file = form.get("photo")
  if (!(file instanceof File)) return NextResponse.json({ error: "Choisissez une image." }, { status: 400 })
  const bytes = Buffer.from(await file.arrayBuffer())
  try {
    const result = await saveAvatar(readSession(request), bytes)
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
    return NextResponse.json({ account: result.account })
  } catch {
    return NextResponse.json({ error: "La photo n’a pas pu être enregistrée. Réessayez." }, { status: 500 })
  }
}
