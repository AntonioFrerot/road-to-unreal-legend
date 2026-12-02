"use client"

import { useEffect, useId, useState, type ReactNode } from "react"

export function DonateGate({
  className,
  ariaLabel,
  children,
}: {
  className?: string
  ariaLabel?: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <>
      <button type="button" className={className} aria-label={ariaLabel} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open ? (
        <div className="donate-notice" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="donate-notice-card"
            onClick={(event) => event.stopPropagation()}
          >
            <p id={titleId}>Les dons seront disponibles le 6 décembre.</p>
            <button type="button" className="btn btn-quiet mt-6 min-h-10 px-4" onClick={() => setOpen(false)}>
              Fermer
            </button>
          </div>
        </div>
      ) : null}
    </>
  )
}
