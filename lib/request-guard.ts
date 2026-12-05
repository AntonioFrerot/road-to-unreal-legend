function requestHost(request: Request) {
  const raw = request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  if (!raw) return null
  return raw.split(",")[0]?.trim().toLowerCase() || null
}

export function sameOrigin(request: Request): boolean {
  const host = requestHost(request)
  if (!host) return false

  const origin = request.headers.get("origin")
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === host
    } catch {
      return false
    }
  }

  const site = request.headers.get("sec-fetch-site")
  return site === "same-origin" || site === "same-site" || site === "none"
}

export function forbidCrossOrigin() {
  return Response.json({ error: "Origine refusée." }, { status: 403, headers: { "Cache-Control": "no-store" } })
}

export async function readJsonObject(request: Request, maxBytes = 8_000): Promise<
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; error: string; status: number }
> {
  const lengthHeader = request.headers.get("content-length")
  if (lengthHeader) {
    const length = Number(lengthHeader)
    if (Number.isFinite(length) && length > maxBytes) {
      return { ok: false, error: "Requête trop volumineuse.", status: 413 }
    }
  }

  let text: string
  try {
    text = await request.text()
  } catch {
    return { ok: false, error: "Requête invalide.", status: 400 }
  }
  if (text.length > maxBytes) return { ok: false, error: "Requête trop volumineuse.", status: 413 }
  if (!text.trim()) return { ok: true, value: {} }

  try {
    const parsed = JSON.parse(text) as unknown
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "Requête invalide.", status: 400 }
    }
    return { ok: true, value: parsed as Record<string, unknown> }
  } catch {
    return { ok: false, error: "Requête invalide.", status: 400 }
  }
}

/** Honeypot + délai anti-bots pour inscription / connexion. */
export function botTrapFailed(input: Record<string, unknown>, { minMs = 1_200, maxMs = 2 * 60 * 60 * 1_000 } = {}) {
  // En local (`next dev`), ne pas bloquer les vrais essais (autofill, hot reload, etc.).
  if (process.env.NODE_ENV !== "production") return false

  const honey = input.website ?? input.fax ?? input.rtul_hp
  if (typeof honey === "string" && honey.trim().length > 0) return true
  if (honey != null && honey !== "") return true

  const openedAt = typeof input.openedAt === "number" ? input.openedAt : Number(input.openedAt)
  if (!Number.isFinite(openedAt) || openedAt <= 0) return true
  const elapsed = Date.now() - openedAt
  // Tolère une légère avance d’horloge client (autofill / décalage réseau).
  if (elapsed < -5_000) return true
  if (elapsed < minMs || elapsed > maxMs) return true
  return false
}
