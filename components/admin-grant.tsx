"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

export function AdminGrant() {
  const router = useRouter()
  const [pseudo, setPseudo] = useState("")
  const [amount, setAmount] = useState("")
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [pending, setPending] = useState<"add" | "remove" | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const direction = submitter instanceof HTMLButtonElement && submitter.value === "remove" ? "remove" : "add"
    setError("")
    setNotice("")
    const jetons = Number(amount)
    if (!pseudo.trim() || !Number.isInteger(jetons) || jetons < 1) {
      setError("Indiquez un pseudo et un montant de jetons.")
      return
    }
    setPending(direction)
    try {
      const response = await fetch("/api/admin/balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pseudo: pseudo.trim(), amount: jetons, direction }),
      })
      const payload = (await response.json()) as { error?: string; balanceCents?: number }
      if (!response.ok || typeof payload.balanceCents !== "number") {
        setError(payload.error || "L’opération a échoué. Réessayez.")
        return
      }
      setNotice(direction === "add" ? "Jetons ajoutés." : "Jetons retirés.")
      setAmount("")
      router.refresh()
    } catch {
      setError("L’opération a échoué. Réessayez.")
    } finally {
      setPending(null)
    }
  }

  return (
    <form className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
      <h2 className="font-display text-3xl tracking-[0.04em]">JETONS</h2>
      <p className="mt-2 text-sm text-white/60">Donner ou retirer des jetons sur un compte, à partir de son pseudo.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm text-white/70">
          Pseudo
          <input
            className="field mt-2"
            name="pseudo"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={24}
            value={pseudo}
            onChange={(event) => setPseudo(event.target.value)}
            required
          />
        </label>
        <label className="block text-sm text-white/70">
          Montant
          <input
            className="field mt-2"
            name="amount"
            inputMode="numeric"
            min={1}
            step={1}
            value={amount}
            onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, ""))}
            required
          />
        </label>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="submit" value="add" className="btn btn-primary" disabled={pending !== null}>
          {pending === "add" ? "Ajout…" : "Donner"}
        </button>
        <button type="submit" value="remove" className="btn btn-quiet" disabled={pending !== null}>
          {pending === "remove" ? "Retrait…" : "Retirer"}
        </button>
      </div>
      {error ? <p className="mt-4 text-sm text-rose-300">{error}</p> : null}
      {notice ? <p className="mt-4 text-sm text-white/75">{notice}</p> : null}
    </form>
  )
}
