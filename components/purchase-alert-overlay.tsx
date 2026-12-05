"use client"

import { useEffect, useRef, useState } from "react"
import { JetonAmount } from "@/components/jeton-amount"

type AlertItem = {
  id: string
  pseudo: string
  cents: number
  title: string
  titles?: string[]
}

const ALERT_SOUND_URL = "/sounds/achat.mp3"

function cardLabel(item: AlertItem) {
  const titles = item.titles && item.titles.length > 1 ? item.titles : [item.title]
  if (titles.length === 1) return titles[0]
  if (titles.length === 2) return `${titles[0]} + ${titles[1]}`
  return `${titles[0]} + ${titles.length - 1} autres`
}

let sharedContext: AudioContext | null = null
let sharedBuffer: AudioBuffer | null = null
let loadPromise: Promise<AudioBuffer | null> | null = null

function getAudioContext() {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return null
  if (!sharedContext || sharedContext.state === "closed") {
    sharedContext = new AudioCtx()
  }
  return sharedContext
}

async function loadAlertBuffer() {
  if (sharedBuffer) return sharedBuffer
  if (loadPromise) return loadPromise
  loadPromise = (async () => {
    try {
      const context = getAudioContext()
      if (!context) return null
      const response = await fetch(ALERT_SOUND_URL, { cache: "force-cache" })
      if (!response.ok) return null
      const raw = await response.arrayBuffer()
      sharedBuffer = await context.decodeAudioData(raw.slice(0))
      return sharedBuffer
    } catch {
      return null
    } finally {
      loadPromise = null
    }
  })()
  return loadPromise
}

async function unlockAlertAudio() {
  const context = getAudioContext()
  if (!context) return false
  try {
    if (context.state === "suspended") await context.resume()
    await loadAlertBuffer()
    // Micro-bip silencieux pour valider l’autoplay OBS / Chrome.
    const gain = context.createGain()
    gain.gain.value = 0.0001
    const osc = context.createOscillator()
    osc.connect(gain)
    gain.connect(context.destination)
    osc.start()
    osc.stop(context.currentTime + 0.04)
    return context.state === "running"
  } catch {
    return false
  }
}

async function playAlertSound() {
  try {
    const context = getAudioContext()
    if (!context) throw new Error("no-audio")
    if (context.state === "suspended") await context.resume()
    const buffer = await loadAlertBuffer()
    if (buffer && context.state === "running") {
      const source = context.createBufferSource()
      const gain = context.createGain()
      gain.gain.value = 1
      source.buffer = buffer
      source.connect(gain)
      gain.connect(context.destination)
      source.start(0)
      return
    }
  } catch {
    // Fallback HTMLAudio ci-dessous.
  }

  try {
    const audio = new Audio(ALERT_SOUND_URL)
    audio.volume = 1
    await audio.play()
    return
  } catch {
    // Bip de secours si le fichier est inaccessible.
  }

  try {
    const context = getAudioContext()
    if (!context) return
    if (context.state === "suspended") await context.resume()
    const osc = context.createOscillator()
    const gain = context.createGain()
    osc.type = "triangle"
    osc.frequency.setValueAtTime(660, context.currentTime)
    osc.frequency.exponentialRampToValueAtTime(880, context.currentTime + 0.18)
    gain.gain.setValueAtTime(0.0001, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.22, context.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.45)
    osc.connect(gain)
    gain.connect(context.destination)
    osc.start()
    osc.stop(context.currentTime + 0.5)
  } catch {
    // Silence si le navigateur bloque encore l’audio.
  }
}

export function PurchaseAlertOverlay({ overlayKey }: { overlayKey: string }) {
  const [current, setCurrent] = useState<AlertItem | null>(null)
  const [visible, setVisible] = useState(false)
  const [soundReady, setSoundReady] = useState(false)
  const cursorRef = useRef<string | null>(null)
  const queueRef = useRef<AlertItem[]>([])
  const busyRef = useRef(false)
  const hideTimer = useRef<number | null>(null)
  const soundReadyRef = useRef(false)

  useEffect(() => {
    soundReadyRef.current = soundReady
  }, [soundReady])

  useEffect(() => {
    void loadAlertBuffer()
    const tryUnlock = () => {
      void unlockAlertAudio().then((ok) => {
        if (ok) setSoundReady(true)
      })
    }
    tryUnlock()
    const onVisible = () => {
      if (document.visibilityState === "visible") tryUnlock()
    }
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("focus", tryUnlock)
    return () => {
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("focus", tryUnlock)
    }
  }, [])

  useEffect(() => {
    let stopped = false

    async function showNext() {
      if (busyRef.current || stopped) return
      const next = queueRef.current.shift()
      if (!next) return
      busyRef.current = true
      setCurrent(next)
      setVisible(true)
      if (soundReadyRef.current) void playAlertSound()
      else void unlockAlertAudio().then((ok) => {
        if (ok) {
          setSoundReady(true)
          void playAlertSound()
        }
      })
      if (hideTimer.current) window.clearTimeout(hideTimer.current)
      hideTimer.current = window.setTimeout(() => {
        setVisible(false)
        window.setTimeout(() => {
          setCurrent(null)
          busyRef.current = false
          void showNext()
        }, 420)
      }, 5_000)
    }

    async function poll() {
      if (stopped || !overlayKey) return
      try {
        const params = new URLSearchParams({ key: overlayKey })
        if (cursorRef.current) params.set("cursor", cursorRef.current)
        const response = await fetch(`/api/overlay/purchases?${params}`, { cache: "no-store" })
        if (!response.ok) return
        const payload = (await response.json()) as { cursor?: string; items?: AlertItem[] }
        if (typeof payload.cursor === "string") cursorRef.current = payload.cursor
        if (Array.isArray(payload.items) && payload.items.length > 0) {
          queueRef.current.push(...payload.items)
          void showNext()
        }
      } catch {
        // Le prochain passage réessaiera.
      }
    }

    void poll()
    const timer = window.setInterval(() => void poll(), 2_500)
    return () => {
      stopped = true
      window.clearInterval(timer)
      if (hideTimer.current) window.clearTimeout(hideTimer.current)
    }
  }, [overlayKey])

  async function enableSound() {
    const ok = await unlockAlertAudio()
    if (ok) {
      setSoundReady(true)
      void playAlertSound()
    }
  }

  if (!overlayKey) {
    return (
      <div className="overlay-missing-key">
        Ajoute <code>?key=TON_SECRET</code> à l’URL de l’overlay.
      </div>
    )
  }

  return (
    <div className="purchase-alert-stage" aria-live="polite">
      <style>{`
        .overlay-missing-key {
          pointer-events: auto;
          margin: 2rem;
          padding: 1rem 1.2rem;
          border-radius: 1rem;
          background: rgba(8, 8, 15, 0.88);
          color: #fff;
          font: 600 1rem/1.4 var(--font-outfit), system-ui, sans-serif;
        }
        .purchase-alert-stage {
          position: fixed;
          inset: 0;
          display: grid;
          place-items: end center;
          padding: 0 2vw 7vh;
          pointer-events: none;
        }
        .purchase-alert-sound {
          pointer-events: auto;
          position: fixed;
          top: 50%;
          left: 50%;
          z-index: 20;
          transform: translate(-50%, -50%);
          border: 2px solid rgba(56, 189, 248, 0.85);
          border-radius: 999px;
          background: rgba(8, 8, 15, 0.96);
          color: #fff;
          padding: 1rem 1.45rem;
          font: 700 1.05rem/1.25 var(--font-outfit), system-ui, sans-serif;
          cursor: pointer;
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
        }
        .purchase-alert-sound:hover {
          border-color: #38bdf8;
          background: rgba(20, 20, 36, 0.98);
        }
        .purchase-alert {
          width: min(920px, 94vw);
          transform: translateY(28px) scale(0.96);
          opacity: 0;
          transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.2, 1), opacity 0.35s ease;
        }
        .purchase-alert.is-on {
          transform: translateY(0) scale(1);
          opacity: 1;
        }
        .purchase-alert-card {
          display: grid;
          gap: 0.35rem;
          border: 1px solid rgba(255, 255, 255, 0.28);
          border-radius: 1.4rem;
          padding: 1.15rem 1.35rem 1.25rem;
          background:
            linear-gradient(135deg, rgba(168, 85, 247, 0.92), rgba(56, 189, 248, 0.78) 55%, rgba(8, 8, 15, 0.92));
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.35);
          color: #fff;
          text-align: center;
        }
        .purchase-alert-kicker {
          font-size: 0.78rem;
          letter-spacing: 0.22em;
          text-transform: uppercase;
          opacity: 0.9;
        }
        .purchase-alert-pseudo {
          font-family: var(--font-display-face), Impact, sans-serif;
          font-size: clamp(2.4rem, 6vw, 4.2rem);
          line-height: 0.92;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }
        .purchase-alert-line {
          font-size: clamp(1.15rem, 2.4vw, 1.55rem);
          font-weight: 650;
        }
        .purchase-alert-card-name {
          margin-top: 0.15rem;
          font-size: clamp(0.95rem, 1.8vw, 1.15rem);
          opacity: 0.92;
        }
        .purchase-alert .jeton-amount {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
        }
        .purchase-alert .jeton-icon {
          width: 1.15em;
          height: 1.15em;
        }
      `}</style>
      {!soundReady ? (
        <button type="button" className="purchase-alert-sound" onClick={() => void enableSound()}>
          Activer le son OBS
        </button>
      ) : null}
      {current ? (
        <div className={`purchase-alert${visible ? " is-on" : ""}`}>
          <div className="purchase-alert-card">
            <p className="purchase-alert-kicker">Nouvelle carte</p>
            <p className="purchase-alert-pseudo">{current.pseudo}</p>
            <p className="purchase-alert-line">
              a acheté pour <JetonAmount count={current.cents} />
            </p>
            <p className="purchase-alert-card-name">{cardLabel(current)}</p>
          </div>
        </div>
      ) : null}
    </div>
  )
}
