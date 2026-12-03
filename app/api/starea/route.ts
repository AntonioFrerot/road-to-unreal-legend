import { NextResponse } from "next/server"
import { allowRequest, clientKey } from "@/lib/rate-limit"
import { syncStareaHistory } from "@/lib/starea"

export async function GET(request: Request) {
  if (!allowRequest(`starea:${clientKey(request)}`, 30, 60_000)) {
    return NextResponse.json({ error: "Trop de tentatives." }, { status: 429 })
  }
  const donations = await syncStareaHistory()
  return NextResponse.json({ donations })
}
