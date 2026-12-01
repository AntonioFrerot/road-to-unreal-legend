import type { ReactNode } from "react"
import { Container } from "@/components/ui"

export function LegalPage({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <article className="pt-28 pb-24">
      <Container className="max-w-3xl">
        <p className="text-xs tracking-[0.24em] text-electric uppercase">Informations</p>
        <h1 className="font-display mt-3 text-5xl tracking-[0.04em] sm:text-6xl">{title}</h1>
        <div className="mt-8 space-y-4 text-base leading-7 text-white/72">{children}</div>
      </Container>
    </article>
  )
}

export function Missing({ value, fallback }: { value: string; fallback: string }) {
  const text = value.trim()
  return <span>{text || fallback}</span>
}
