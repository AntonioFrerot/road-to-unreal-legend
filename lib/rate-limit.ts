const buckets = new Map<string, { count: number; reset: number }>()
const MAX_BUCKETS = 8_000

function prune(now: number) {
  if (buckets.size < MAX_BUCKETS) return
  for (const [key, value] of buckets) {
    if (now > value.reset) buckets.delete(key)
  }
  if (buckets.size < MAX_BUCKETS) return
  const overflow = buckets.size - Math.floor(MAX_BUCKETS * 0.75)
  let removed = 0
  for (const key of buckets.keys()) {
    buckets.delete(key)
    removed += 1
    if (removed >= overflow) break
  }
}

export function allowRequest(key: string, limit = 8, windowMs = 60_000): boolean {
  const now = Date.now()
  prune(now)
  const current = buckets.get(key)
  if (!current || now > current.reset) {
    buckets.set(key, { count: 1, reset: now + windowMs })
    return true
  }
  if (current.count >= limit) return false
  current.count += 1
  return true
}

export function clientKey(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim()
  if (realIp) return realIp.slice(0, 80)
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  if (forwarded) return forwarded.slice(0, 80)
  return "local"
}

export function tooManyRequests(message = "Trop de tentatives. Réessayez dans une minute.", retryAfterSec = 60) {
  return Response.json(
    { error: message },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSec),
        "Cache-Control": "no-store",
      },
    },
  )
}
