"use client"

import { useEffect, useId, useRef, useState } from "react"
import { X } from "lucide-react"
import { twitchChannels } from "@/config/links"
import { TwitchGlyph } from "@/components/icons"

export function TwitchWatchButton({
  label,
  className,
  labelClassName = "",
}: {
  label: string
  className: string
  labelClassName?: string
}) {
  const [open, setOpen] = useState(false)
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    dialogRef.current?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <TwitchGlyph />
        <span className={labelClassName}>{label}</span>
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <button
            type="button"
            className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm"
            aria-label="Fermer"
            onClick={() => setOpen(false)}
          />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="glass-line relative w-full max-w-md rounded-[1.5rem] p-6 outline-none"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs tracking-[0.22em] text-electric uppercase">Twitch</p>
                <h2 id={titleId} className="font-display mt-2 text-4xl tracking-wide">
                  CHOISIR UNE CHAÎNE
                </h2>
                <p className="mt-2 text-sm text-white/65">Les deux joueurs seront en live.</p>
              </div>
              <button type="button" className="btn btn-quiet min-h-10 px-3" onClick={() => setOpen(false)}>
                <X className="h-4 w-4" />
                <span className="sr-only">Fermer</span>
              </button>
            </div>
            <ul className="mt-6 space-y-3">
              {twitchChannels.map((channel) => (
                <li key={channel.id}>
                  <a
                    href={channel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-4 rounded-2xl border border-white/12 bg-white/4 px-4 py-4 transition hover:border-electric/70 hover:bg-electric/10"
                    onClick={() => setOpen(false)}
                  >
                    <span>
                      <span className="block text-lg">{channel.name}</span>
                      <span className="mt-1 block text-sm text-white/50">twitch.tv/{channel.name}</span>
                    </span>
                    <TwitchGlyph className="h-5 w-5 shrink-0 text-electric" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </>
  )
}
