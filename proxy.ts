import { NextResponse, type NextRequest } from "next/server"
import { allowRequest, clientKey, tooManyRequests } from "@/lib/rate-limit"

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname
  if (!path.startsWith("/api/")) return NextResponse.next()
  // Les webhooks signés ne doivent pas être freinés ici.
  if (path.startsWith("/api/webhooks/")) return NextResponse.next()

  const ip = clientKey(request)
  const write = request.method !== "GET" && request.method !== "HEAD" && request.method !== "OPTIONS"

  if (write) {
    if (!allowRequest(`edge-write:${ip}`, 90, 60_000)) {
      return tooManyRequests("Trop de requêtes. Réessayez dans une minute.", 60)
    }
    if (path.startsWith("/api/accounts") && !allowRequest(`edge-auth:${ip}`, 20, 60_000)) {
      return tooManyRequests("Trop de tentatives sur les comptes. Réessayez plus tard.", 60)
    }
  } else if (!allowRequest(`edge-read:${ip}`, 180, 60_000)) {
    return tooManyRequests("Trop de requêtes. Réessayez dans une minute.", 60)
  }

  return NextResponse.next()
}

export const config = {
  matcher: "/api/:path*",
}
