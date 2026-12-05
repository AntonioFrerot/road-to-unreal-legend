"use client"

import { useEffect, useRef, useState } from "react"
import { JetonAmount } from "@/components/jeton-amount"

type AlertItem = {
  id: string
  type: "purchase" | "defend"
  scope?: "current" | "upcoming"
  pseudo: string
  cents: number
  title: string
  titles?: string[]
  at?: string
  createdAt?: string
}

const SOUND_PURCHASE = "/sounds/achat.mp3"
const SOUND_DEFEND_UPCOMING = "/sounds/defend-upcoming.mp3"
const SOUND_DEFEND_CURRENT = "/sounds/defend-current.mp3"

function cardLabel(item: AlertItem) {
  const titles = item.titles && item.titles.length > 1 ? item.titles : [item.title]
  if (titles.length === 1) return titles[0]
  if (titles.length === 2) return `${titles[0]} + ${titles[1]}`
  return `${titles[0]} + ${titles.length - 1} autres`
}

function soundForAlert(item: AlertItem) {
  if (item.type === "defend" && item.scope === "current") return SOUND_DEFEND_CURRENT
  if (item.type === "defend") return SOUND_DEFEND_UPCOMING
  return SOUND_PURCHASE
}

function normalizeAlert(raw: AlertItem): AlertItem {
  if (raw.type === "purchase" || raw.type === "defend") return raw
  // Ancien format overlay (achat seul).
  return { ...raw, type: "purchase" }
}

export function PurchaseAlertOverlay({ overlayKey }: { overlayKey: string }) {
  const [current, setCurrent] = useState<AlertItem | null>(null)
  const [visible, setVisible] = useState(false)
  const [needsObsAudio, setNeedsObsAudio] = useState(false)
  const cursorRef = useRef<string | null>(null)
  const queueRef = useRef<AlertItem[]>([])
  const busyRef = useRef(false)
  const hideTimer = useRef<number | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  async function playAlertSound(item: AlertItem) {
    const src = soundForAlert(item)
    const node = audioRef.current
    try {
      if (node) {
        if (node.getAttribute("src") !== src) {
          node.src = src
          node.load()
        }
        node.pause()
        node.currentTime = 0
        node.muted = false
        node.volume = 1
        await node.play()
        setNeedsObsAudio(false)
        return
      }
    } catch {
      // Essaie un second lecteur.
    }

    try {
      const audio = new Audio(src)
      audio.volume = 1
      audio.muted = false
      await audio.play()
      setNeedsObsAudio(false)
    } catch {
      setNeedsObsAudio(true)
    }
  }

  useEffect(() => {
    const node = audioRef.current
    if (!node) return
    node.preload = "auto"
    node.volume = 1
    for (const src of [SOUND_PURCHASE, SOUND_DEFEND_UPCOMING, SOUND_DEFEND_CURRENT]) {
      const preload = new Audio(src)
      preload.preload = "auto"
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
      void playAlertSound(next)
      if (hideTimer.current) window.clearTimeout(hideTimer.current)
      hideTimer.current = window.setTimeout(() => {
        setVisible(false)
        window.setTimeout(() => {
          setCurrent(null)
          busyRef.current = false
          void showNext()
        }, 420)
      }, 5_500)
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
          queueRef.current.push(...payload.items.map(normalizeAlert))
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

  if (!overlayKey) {
    return (
      <div className="overlay-missing-key">
        Ajoute <code>?key=TON_SECRET</code> à l’URL de l’overlay.
      </div>
    )
  }

  const isDefend = current?.type === "defend"
  const isCurrentDefend = isDefend && current?.scope === "current"
  const kicker = isDefend ? (isCurrentDefend ? "Défense · en cours" : "Défense · à venir") : "Nouvelle carte"
  const actionLine = isDefend
    ? isCurrentDefend
      ? "a défendu l’événement en cours pour"
      : "a défendu l’événement à venir pour"
    : "a acheté pour"

  return (
    <div className="purchase-alert-stage" aria-live="polite">
      <audio ref={audioRef} preload="auto" playsInline />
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
        .purchase-alert-obs-hint {
          position: fixed;
          top: 1.2rem;
          left: 50%;
          z-index: 30;
          width: min(34rem, 92vw);
          transform: translateX(-50%);
          border: 3px solid #fde047;
          border-radius: 1rem;
          background: #fde047;
          color: #111827;
          padding: 0.95rem 1.1rem;
          font: 750 0.98rem/1.35 var(--font-outfit), system-ui, sans-serif;
          text-align: center;
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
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
        .purchase-alert-card.is-defend-upcoming {
          background:
            linear-gradient(135deg, rgba(56, 189, 248, 0.95), rgba(14, 165, 233, 0.78) 55%, rgba(8, 8, 15, 0.92));
        }
        .purchase-alert-card.is-defend-current {
          background:
            linear-gradient(135deg, rgba(251, 146, 60, 0.95), rgba(239, 68, 68, 0.8) 55%, rgba(8, 8, 15, 0.92));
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
      {needsObsAudio ? (
        <div className="purchase-alert-obs-hint">
          Dans OBS : clic droit sur cette source → Propriétés → coche « Contrôler l’audio via OBS », puis OK. Ensuite Actualiser la source.
        </div>
      ) : null}
      {current ? (
        <div className={`purchase-alert${visible ? " is-on" : ""}`}>
          <div
            className={`purchase-alert-card${
              isDefend ? (isCurrentDefend ? " is-defend-current" : " is-defend-upcoming") : ""
            }`}
          >
            <p className="purchase-alert-kicker">{kicker}</p>
            <p className="purchase-alert-pseudo">{current.pseudo}</p>
            <p className="purchase-alert-line">
              {actionLine} <JetonAmount count={current.cents} />
            </p>
            <p className="purchase-alert-card-name">{cardLabel(current)}</p>
          </div>
        </div>
      ) : null}
    </div>
  )
}
