import { NextResponse } from "next/server"

export const SESSION_COOKIE = "rtul_session"

export function readSession(request: Request) {
  const header = request.headers.get("cookie") ?? ""
  const match = header.match(/(?:^|;\s*)rtul_session=([^;]+)/)
  if (!match?.[1]) return undefined
  try {
    return decodeURIComponent(match[1])
  } catch {
    return undefined
  }
}

const cookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
}

export function withSession(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, { ...cookie, maxAge: 60 * 60 * 24 * 30 })
  return response
}

export function clearSession(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", { ...cookie, maxAge: 0 })
  return response
}
