export function sanitizeDisplayName(input: unknown): string | null {
  if (typeof input !== "string") return null
  const cleaned = input
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()

  if (cleaned.length < 2 || cleaned.length > 24) return null
  if (/[@/\\]/.test(cleaned) || /https?:/i.test(cleaned)) return null
  if (/\d{12,}/.test(cleaned.replace(/\s/g, ""))) return null
  return cleaned
}

export function cardJetons(cents: number): number {
  return Math.ceil(cents / 100) * 100
}

export function formatJetons(count: number): string {
  const value = Math.max(0, Math.round(count))
  const label = value === 1 ? "jeton" : "jetons"
  return `${new Intl.NumberFormat("fr-FR").format(value)} ${label}`
}

export function formatEuro(cents: number): string {
  const hasCents = cents % 100 !== 0
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

export function formatInt(value: number): string {
  return new Intl.NumberFormat("fr-FR").format(value)
}

export function eurosToCents(input: string): number | null {
  const normalized = input.trim().replace(",", ".")
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null
  const [whole, fraction = ""] = normalized.split(".")
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"))
  if (!Number.isInteger(cents)) return null
  if (cents < 100 || cents > 1_000_000) return null
  return cents
}
