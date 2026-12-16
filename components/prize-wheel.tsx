"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { X } from "lucide-react"
import { useAccount } from "@/components/account-provider"
import { wheelColors, wheelPrizes } from "@/config/wheel"
import { JetonAmount } from "@/components/jeton-amount"
import { useDialogScrollLock } from "@/components/dialog-scroll-lock"

const SLICE = 360 / wheelPrizes.length
const CX = 120
const CY = 120
const RADIUS = 104

function WheelLabel({ prize, mid }: { prize: number; mid: number }) {
  const rad = ((mid - 90) * Math.PI) / 180
  const x = CX + Math.cos(rad) * 98
  const y = CY + Math.sin(rad) * 98
  return (
    <g transform={`translate(${x} ${y}) rotate(${mid - 90})`}>
      <text className="wheel-slice-value" x="-17" y="0" textAnchor="end" dominantBaseline="central">
        {prize}
      </text>
      <image href="/jeton.png" x="-14" y="-7" width="14" height="14" />
    </g>
  )
}

function WheelButtonIcon() {
  const cx = 40
  const cy = 40
  const radius = 39
  const slice = 360 / wheelPrizes.length
  return (
    <svg className="wheel-fab-svg" viewBox="0 0 80 80" aria-hidden="true">
      <g className="wheel-fab-rotor">
        {wheelPrizes.map((prize, index) => {
          const start = ((index * slice - 90) * Math.PI) / 180
          const end = (((index + 1) * slice - 90) * Math.PI) / 180
          const x1 = cx + radius * Math.cos(start)
          const y1 = cy + radius * Math.sin(start)
          const x2 = cx + radius * Math.cos(end)
          const y2 = cy + radius * Math.sin(end)
          return (
            <path
              key={`${prize}-${index}`}
              d={`M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2} Z`}
              fill={wheelColors[index]}
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="0.8"
            />
          )
        })}
        <circle cx={cx} cy={cy} r="8" fill="#ffffff" />
      </g>
    </svg>
  )
}

function wedge(index: number) {
  const start = ((index * SLICE - 90) * Math.PI) / 180
  const end = (((index + 1) * SLICE - 90) * Math.PI) / 180
  const x1 = CX + RADIUS * Math.cos(start)
  const y1 = CY + RADIUS * Math.sin(start)
  const x2 = CX + RADIUS * Math.cos(end)
  const y2 = CY + RADIUS * Math.sin(end)
  return `M ${CX} ${CY} L ${x1} ${y1} A ${RADIUS} ${RADIUS} 0 0 1 ${x2} ${y2} Z`
}

function delayLabel(iso: string, now: number) {
  const ms = Date.parse(iso) - now
  if (ms <= 0) return null
  const minutes = Math.max(1, Math.ceil(ms / 60_000))
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours <= 0) return `${rest} min`
  if (rest === 0) return `${hours} h`
  return `${hours} h ${String(rest).padStart(2, "0")} min`
}

export function PrizeWheel() {
  const { account, openAuth, openRecharge, refresh, wheelEnabled } = useAccount()
  const [open, setOpen] = useState(false)
  const [spinning, setSpinning] = useState(false)
  const [won, setWon] = useState<number | null>(null)
  const [error, setError] = useState("")
  const [now, setNow] = useState<number | null>(null)
  const rotationRef = useRef(0)
  const rotorRef = useRef<SVGGElement | null>(null)
  const frameRef = useRef<number | null>(null)
  useDialogScrollLock(open)

  function applyRotation(angle: number) {
    rotationRef.current = angle
    const node = rotorRef.current
    if (!node) return
    // SVG rotate(cx,cy) : rotation fiable autour du centre (sans CSS transform).
    node.setAttribute("transform", `rotate(${angle} ${CX} ${CY})`)
    node.style.transform = ""
  }

  useLayoutEffect(() => {
    if (!open) return
    applyRotation(rotationRef.current)
  })

  useEffect(() => {
    if (!open) return
    const tick = () => setNow(Date.now())
    tick()
    const timer = window.setInterval(tick, 30_000)
    return () => window.clearInterval(timer)
  }, [open])

  useEffect(() => {
    return () => {
      if (frameRef.current != null) window.cancelAnimationFrame(frameRef.current)
    }
  }, [])

  const wait = account?.nextSpinAt && now != null ? delayLabel(account.nextSpinAt, now) : null
  const needsDonation = Boolean(account && !account.hasDonated)
  const locked = Boolean(account && (needsDonation || wait))

  function openWheel() {
    setNow(Date.now())
    setOpen(true)
    setWon(null)
    setError("")
    void refresh()
  }

  async function spin() {
    if (spinning || !wheelEnabled) return
    if (!account) {
      openAuth(undefined, "create")
      return
    }
    setSpinning(true)
    setWon(null)
    setError("")
    try {
      const response = await fetch("/api/wheel", { method: "POST" })
      const payload = (await response.json()) as { index?: number; jetons?: number; error?: string }
      const index = payload.index
      const jetons = payload.jetons
      if (!response.ok || typeof index !== "number" || typeof jetons !== "number") {
        setError(payload.error || "La roue n’a pas tourné. Réessayez.")
        setSpinning(false)
        void refresh()
        return
      }
      const landing = (360 - (index * SLICE + SLICE / 2)) % 360
      const from = rotationRef.current
      const current = ((from % 360) + 360) % 360
      const delta = (landing - current + 360) % 360
      const target = from + 360 * 6 + delta
      if (frameRef.current != null) {
        window.cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      const duration = reduce ? 1800 : 5200
      const started = performance.now()
      const frame = (time: number) => {
        const progress = Math.min(1, (time - started) / duration)
        const eased = 1 - (1 - progress) ** 3
        applyRotation(from + (target - from) * eased)
        if (progress < 1) {
          frameRef.current = requestAnimationFrame(frame)
          return
        }
        frameRef.current = null
        applyRotation(target)
        setWon(jetons)
        setSpinning(false)
        void refresh()
      }
      frameRef.current = requestAnimationFrame(frame)
    } catch {
      setError("La roue n’a pas tourné. Réessayez.")
      setSpinning(false)
    }
  }

  let buttonLabel = "Tourner"
  if (!wheelEnabled) buttonLabel = "Roue désactivée"
  else if (!account) buttonLabel = "Créer un compte"
  else if (spinning) buttonLabel = "La roue tourne"
  else if (!account.hasDonated) buttonLabel = "Un don requis"
  else if (wait) buttonLabel = `Dans ${wait}`

  return (
    <>
      <style>{`
        @keyframes wheel-fab-spin {
          to { transform: rotate(360deg); }
        }
        .wheel-fab {
          display: grid !important;
          width: 5.35rem !important;
          height: auto !important;
          gap: 0.28rem !important;
          padding: 0.28rem 0.28rem 0.46rem !important;
          border: 2px solid rgba(255, 255, 255, 0.85) !important;
          border-radius: 1.6rem !important;
          background: linear-gradient(180deg, rgba(18, 18, 29, 0.96), rgba(8, 8, 15, 0.98)) !important;
          box-shadow: 0 12px 24px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(168, 85, 247, 0.18) inset !important;
        }
        .wheel-fab:hover {
          transform: scale(1.06) !important;
          border-color: #38bdf8 !important;
          box-shadow: 0 0 0 1px rgba(245, 243, 255, 0.22) inset, 0 14px 28px rgba(0, 0, 0, 0.5), 0 0 18px rgba(56, 189, 248, 0.28) !important;
        }
        .wheel-fab:active {
          transform: scale(0.96) !important;
        }
        .wheel-fab-label {
          font-size: 0.56rem !important;
          font-weight: 800 !important;
          letter-spacing: 0.16em !important;
          text-transform: uppercase !important;
          color: #ffffff !important;
          text-align: center !important;
          line-height: 1 !important;
        }
        .wheel-fab-hint {
          font-size: 0.5rem !important;
          letter-spacing: 0.08em !important;
          color: rgba(255, 255, 255, 0.62) !important;
          text-transform: none !important;
          text-align: center !important;
          line-height: 1 !important;
        }
        .wheel-fab-rotor {
          transform-box: view-box !important;
          transform-origin: 40px 40px !important;
          animation: wheel-fab-spin 16s linear infinite !important;
        }
      `}</style>
      <button type="button" className="wheel-fab" aria-label="Ouvrir la roue" onClick={openWheel}>
        <WheelButtonIcon />
        <span className="wheel-fab-label">La roue</span>
      </button>
      {open ? (
        <div className="dialog-layer fixed inset-0 z-50 flex overflow-y-auto p-4">
          <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={() => !spinning && setOpen(false)} />
          <div role="dialog" aria-modal="true" aria-labelledby="roue-title" className="wheel-panel glass-line relative m-auto w-full max-w-md rounded-[1.5rem] p-6 text-center">
            <div className="flex items-start justify-between gap-4 text-left">
              <div>
                <p className="text-xs tracking-[0.22em] text-electric uppercase">Un tour toutes les 24 heures</p>
                <h2 id="roue-title" className="font-display mt-1 text-4xl tracking-wide">
                  LA ROUE
                </h2>
              </div>
              <button type="button" className="btn btn-quiet min-h-10 px-3" disabled={spinning} onClick={() => setOpen(false)}>
                <X className="h-4 w-4" />
                <span className="sr-only">Fermer</span>
              </button>
            </div>
            <div className="wheel-stage">
              <div className="wheel-glow" aria-hidden="true" />
              <svg className="wheel-svg" viewBox="0 0 240 240" role="img" aria-label="Roue des récompenses">
                <defs>
                  <radialGradient id="wheel-sheen" cx="34%" cy="28%" r="70%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
                    <stop offset="42%" stopColor="#ffffff" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="wheel-rim" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#f5f3ff" />
                    <stop offset="35%" stopColor="#c4b5fd" />
                    <stop offset="68%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#a855f7" />
                  </linearGradient>
                  <radialGradient id="wheel-hub" cx="40%" cy="35%" r="70%">
                    <stop offset="0%" stopColor="#2a2144" />
                    <stop offset="100%" stopColor="#08080f" />
                  </radialGradient>
                </defs>
                <circle cx={CX} cy={CY} r="116" fill="none" stroke="url(#wheel-rim)" strokeWidth="7" />
                <circle cx={CX} cy={CY} r="110.5" fill="none" stroke="rgba(8,8,15,0.85)" strokeWidth="3" />
                <g ref={rotorRef} className="wheel-rotor">
                  {wheelPrizes.map((prize, index) => {
                    const mid = index * SLICE + SLICE / 2
                    return (
                      <g key={`${prize}-${index}`}>
                        <path d={wedge(index)} fill={wheelColors[index]} stroke="#08080f" strokeWidth="1.6" />
                        <WheelLabel prize={prize} mid={mid} />
                      </g>
                    )
                  })}
                </g>
                <circle cx={CX} cy={CY} r={RADIUS} fill="url(#wheel-sheen)" />
                <polygon points="111,2 129,2 120,26" fill="#ffffff" />
                <circle cx={CX} cy={CY} r="28" fill="url(#wheel-hub)" stroke="url(#wheel-rim)" strokeWidth="3" />
                <image href="/jeton.png" x="104" y="104" width="32" height="32" />
              </svg>
            </div>
            <button
              type="button"
              className="btn btn-primary mt-5 w-full"
              disabled={!wheelEnabled || spinning || (locked && !needsDonation)}
              onClick={() => {
                if (!wheelEnabled) return
                if (needsDonation) {
                  openRecharge()
                  return
                }
                void spin()
              }}
            >
              {buttonLabel}
            </button>
            {!wheelEnabled ? (
              <p className="mt-3 text-sm text-white/75">La roue est temporairement désactivée.</p>
            ) : null}
            {wheelEnabled && account && !account.hasDonated ? (
              <p className="mt-3 text-sm leading-6 text-white/75">
                Faites un don avec votre pseudo <strong className="text-white">{account.pseudo}</strong> pour débloquer un tour toutes les 24 heures.{" "}
                <button type="button" className="text-electric underline" onClick={openRecharge}>
                  Recharger
                </button>
              </p>
            ) : null}
            {wheelEnabled && account && account.hasDonated && wait ? (
              <p className="mt-3 text-sm text-white/75">Prochain tour dans {wait}.</p>
            ) : null}
            {wheelEnabled && !account ? (
              <p className="mt-3 text-sm text-white/75">
                <button type="button" className="text-electric underline underline-offset-4" onClick={() => openAuth(undefined, "login")}>
                  Connectez-vous
                </button>{" "}
                ou{" "}
                <button type="button" className="text-electric underline underline-offset-4" onClick={() => openAuth(undefined, "create")}>
                  créez un compte
                </button>{" "}
                pour tourner la roue.
              </p>
            ) : null}
            {won !== null ? (
              <p className="mt-3 text-lg text-white">
                Vous gagnez <JetonAmount count={won} />.
              </p>
            ) : null}
            {error ? <p className="mt-3 text-sm text-white">{error}</p> : null}
          </div>
        </div>
      ) : null}
    </>
  )
}
