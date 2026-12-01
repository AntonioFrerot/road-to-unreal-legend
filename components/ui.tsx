"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { formatEuro, formatInt } from "@/lib/text"

export function Container({
  children,
  className = "",
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={`mx-auto w-full max-w-[1180px] px-5 sm:px-8 ${className}`}>{children}</div>
}

export function Kicker({ index, children }: { index: string; children: ReactNode }) {
  return (
    <p className="mb-4 flex items-center gap-3 text-[0.72rem] font-semibold tracking-[0.28em] text-electric uppercase">
      <span className="h-px w-8 bg-electric/80" />
      {index} — {children}
    </p>
  )
}

export function Reveal({
  children,
  className = "",
}: {
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setVisible(true)
        observer.disconnect()
      },
      { threshold: 0.16 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className={`reveal ${visible ? "is-in" : ""} ${className}`}>
      {children}
    </div>
  )
}

export function CountUp({ value, mode }: { value: number; mode: "euro" | "int" }) {
  const format = mode === "euro" ? formatEuro : formatInt
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(value)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let frame = 0
    let started = false
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || started) return
        started = true
        const start = performance.now()
        const tick = (now: number) => {
          const progress = Math.min(1, (now - start) / 900)
          const eased = 1 - (1 - progress) ** 3
          setShown(Math.round(value * eased))
          if (progress < 1) frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold: 0.5 },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [value])

  return <span ref={ref}>{format(shown)}</span>
}
