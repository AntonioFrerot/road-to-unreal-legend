"use client"

import { useEffect, useRef } from "react"

type Dot = { x: number; y: number; r: number; v: number; a: number; hue: number }

function ParticleField() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (window.matchMedia("(max-width: 767px)").matches) return
    const context = canvas.getContext("2d")
    if (!context) return

    const dots: Dot[] = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() < 0.14 ? 2.1 : 1,
      v: 0.00012 + Math.random() * 0.00032,
      a: 0.25 + Math.random() * 0.6,
      hue: Math.random() > 0.45 ? 268 : 198,
    }))

    let frame = 0
    let running = true

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(canvas.clientWidth * ratio)
      canvas.height = Math.floor(canvas.clientHeight * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    const draw = () => {
      if (!running) return
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      context.clearRect(0, 0, width, height)
      for (const dot of dots) {
        dot.y -= dot.v
        dot.x += Math.sin(dot.y * 14) * 0.00008
        if (dot.y < -0.02) {
          dot.y = 1.02
          dot.x = Math.random()
        }
        context.beginPath()
        context.fillStyle = `hsla(${dot.hue} 92% 72% / ${dot.a})`
        context.arc(dot.x * width, dot.y * height, dot.r, 0, Math.PI * 2)
        context.fill()
      }
      frame = requestAnimationFrame(draw)
    }

    resize()
    frame = requestAnimationFrame(draw)
    const onResize = () => resize()
    const onHide = () => {
      running = !document.hidden
      if (running) frame = requestAnimationFrame(draw)
      else cancelAnimationFrame(frame)
    }
    window.addEventListener("resize", onResize)
    document.addEventListener("visibilitychange", onHide)
    return () => {
      running = false
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", onResize)
      document.removeEventListener("visibilitychange", onHide)
    }
  }, [])

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />
}

export function CosmicBackground() {
  return (
    <div className="cosmos fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="starfield absolute inset-0" />
      <div className="logo-wash">
        <img src="/logo.png" alt="" className="logo-wash-bloom" />
        <img src="/logo.png" alt="" className="logo-wash-image" />
      </div>
      <div className="orb orb-violet" />
      <div className="orb orb-blue" />
      <ParticleField />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,8,15,0.72)_0%,rgba(8,8,15,0.34)_36%,rgba(8,8,15,0.62)_100%)]" />
    </div>
  )
}
