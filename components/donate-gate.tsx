import Link from "next/link"
import type { ReactNode } from "react"

export function DonateGate({
  className,
  ariaLabel,
  children,
}: {
  className?: string
  ariaLabel?: string
  children: ReactNode
}) {
  return (
    <Link href="/dons" className={className} aria-label={ariaLabel}>
      {children}
    </Link>
  )
}
