"use client"

import { useEffect, useRef } from "react"

const STEP = 3000
const FADE = 650
const WORDS = ["Faire un don", "Nous saboter"] as const

export function DonateWord() {
  const refs = useRef<Array<HTMLSpanElement | null>>([])

  useEffect(() => {
    const fadeTo = (active: number, animate: boolean) => {
      refs.current.forEach((node, index) => {
        if (!node) return
        const target = index === active ? 1 : 0
        const start = target === 1 ? 0 : 1
        node.getAnimations().forEach((animation) => animation.cancel())
        if (!animate) {
          node.style.opacity = String(target)
          return
        }
        node.style.opacity = String(start)
        node.animate([{ opacity: start }, { opacity: target }], {
          duration: FADE,
          easing: "linear",
          fill: "forwards",
        })
      })
    }

    let timer = 0
    const arm = () => {
      timer = window.setTimeout(() => {
        fadeTo(Math.floor(Date.now() / STEP) % WORDS.length, true)
        arm()
      }, STEP - (Date.now() % STEP))
    }

    fadeTo(Math.floor(Date.now() / STEP) % WORDS.length, false)
    arm()
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <span className="donate-swap" aria-hidden="true">
      {WORDS.map((word, index) => (
        <span key={word} ref={(node) => { refs.current[index] = node }} style={{ opacity: index === 0 ? 1 : 0 }}>
          {word}
        </span>
      ))}
    </span>
  )
}
