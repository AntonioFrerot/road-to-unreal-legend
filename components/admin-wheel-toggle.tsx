"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export function AdminWheelToggle({ enabled }: { enabled: boolean }) {
  const router = useRouter()
  const [active, setActive] = useState(enabled)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  async function toggle() {
    setError("")
    setNotice("")
    setPending(true)
    const next = !active
    try {
      const response = await fetch("/api/admin/wheel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      })
      const payload = (await response.json()) as { error?: string; wheelEnabled?: boolean }
      if (!response.ok || typeof payload.wheelEnabled !== "boolean") {
        setError(payload.error || "L’opération a échoué. Réessayez.")
        return
      }
      setActive(payload.wheelEnabled)
      setNotice(payload.wheelEnabled ? "La roue est réactivée." : "La roue est désactivée : plus personne ne peut tourner.")
      router.refresh()
    } catch {
      setError("L’opération a échoué. Réessayez.")
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5 sm:p-6">
      <h2 className="font-display text-3xl tracking-[0.04em]">ROUE</h2>
      <p className="mt-2 text-sm text-white/60">Active ou coupe la possibilité de tourner la roue sur le site.</p>
      <p className="mt-3 text-sm text-white/80">
        État :{" "}
        <span className={active ? "text-emerald-300" : "text-rose-300"}>{active ? "Activée" : "Désactivée"}</span>
      </p>
      <button type="button" className="btn btn-primary mt-5" disabled={pending} onClick={() => void toggle()}>
        {pending ? "…" : active ? "Désactiver la roue" : "Réactiver la roue"}
      </button>
      {error ? <p className="mt-4 text-sm text-rose-300">{error}</p> : null}
      {notice ? <p className="mt-4 text-sm text-white/75">{notice}</p> : null}
    </section>
  )
}
