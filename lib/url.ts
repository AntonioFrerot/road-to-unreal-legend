export function safeHttpsUrl(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed) return null

  try {
    const url = new URL(trimmed)
    if (url.protocol !== "https:") return null
    if (url.username || url.password) return null
    return url.toString()
  } catch {
    return null
  }
}

export function metadataBaseFromEnv(): URL | undefined {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (!value) return undefined
  try {
    const url = new URL(value)
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined
    return new URL(url.origin)
  } catch {
    return undefined
  }
}
