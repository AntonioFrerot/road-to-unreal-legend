import { formatInt } from "@/lib/text"

export function JetonAmount({ count }: { count: number }) {
  const value = Math.max(0, Math.round(count))
  return (
    <span className="jeton-amount">
      {formatInt(value)}
      <img src="/jeton.png" alt={value === 1 ? "jeton" : "jetons"} className="jeton-icon" />
    </span>
  )
}
