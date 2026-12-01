const buckets = new Map<string, { count: number; reset: number }>()

export function allowRequest(key: string, limit = 8, windowMs = 60_000): boolean {
  const now = Date.now()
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
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  return forwarded || "local"
}
