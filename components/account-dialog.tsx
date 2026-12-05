"use client"

import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import { X } from "lucide-react"
import { useDialogScrollLock } from "@/components/dialog-scroll-lock"
import { PasswordField } from "@/components/password-field"
import type { PublicAccount } from "@/lib/public-account"

export function AccountDialog({
  open,
  challenge,
  initialMode = "create",
  onClose,
  onReady,
}: {
  open: boolean
  challenge?: { title: string; cents: number } | null
  initialMode?: "create" | "login"
  onClose: () => void
  onReady: (account: PublicAccount) => void
}) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const openedAtRef = useRef(0)
  const wasOpenRef = useRef(false)
  const onCloseRef = useRef(onClose)
  const [mode, setMode] = useState<"create" | "login">(initialMode)
  const [pseudo, setPseudo] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  useDialogScrollLock(open)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false
      return
    }
    if (!wasOpenRef.current) {
      openedAtRef.current = Date.now()
      wasOpenRef.current = true
    }
    setMode(initialMode)
    dialogRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current()
    }
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
    }
  }, [open, initialMode])

  if (!open) return null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setPending(true)
    try {
      // Lire pseudo/mdp depuis le DOM : l’autofill remplit parfois sans déclencher onChange React.
      const form = new FormData(event.currentTarget)
      const typedPseudo = String(form.get("pseudo") ?? pseudo).trim()
      const typedPassword = String(form.get("password") ?? password)
      // Honeypot volontairement vide côté client (l’autofill le pollue sinon).
      const openedAt = openedAtRef.current > 0 ? openedAtRef.current : Date.now() - 1_000
      const response = await fetch(mode === "create" ? "/api/accounts" : "/api/accounts/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          pseudo: typedPseudo,
          password: typedPassword,
          website: "",
          openedAt,
        }),
      })
      const payload = (await response.json()) as { account?: PublicAccount; error?: string }
      if (!response.ok || !payload.account) {
        setError(payload.error || "L’opération a échoué. Réessayez.")
        return
      }
      onReady(payload.account)
      onClose()
    } catch {
      setError("L’opération a échoué. Réessayez.")
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="dialog-layer fixed inset-0 z-50 flex overflow-y-auto p-4">
      <button type="button" className="absolute inset-0 bg-[#08080f]/80 backdrop-blur-sm" aria-label="Fermer" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="glass-line relative m-auto w-full max-w-md rounded-[1.5rem] p-6 outline-none"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.22em] text-electric uppercase">Compte</p>
            <h2 id={titleId} className="font-display mt-2 text-4xl tracking-wide">
              {mode === "create" ? "CRÉEZ VOTRE COMPTE" : "CONNEXION"}
            </h2>
            <p className="mt-2 text-sm text-white/65">
              {challenge
                ? `Pour obtenir « ${challenge.title} », connectez-vous avec un pseudo et un mot de passe.`
                : "Un pseudo et un mot de passe suffisent."}
            </p>
          </div>
          <button type="button" className="btn btn-quiet min-h-10 px-3" onClick={onClose}>
            <X className="h-4 w-4" />
            <span className="sr-only">Fermer</span>
          </button>
        </div>
        <form className="mt-6" onSubmit={submit}>
          <div>
            <label className="block text-sm text-white/70" htmlFor="account-pseudo">
              Pseudo
            </label>
            <input
              id="account-pseudo"
              className="field mt-2"
              name="pseudo"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="next"
              maxLength={24}
              value={pseudo}
              onChange={(event) => setPseudo(event.target.value)}
              required
            />
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0">
            <label>
              Fax
              <input type="text" name="rtul_hp" tabIndex={-1} autoComplete="off" value="" readOnly />
            </label>
          </div>
          <PasswordField
            className="mt-4"
            label="Mot de passe"
            name="password"
            autoComplete={mode === "create" ? "new-password" : "current-password"}
            enterKeyHint="done"
            minLength={8}
            maxLength={72}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {error ? <p className="mt-4 text-sm text-white">{error}</p> : null}
          <button type="submit" className="btn btn-primary mt-6 w-full" disabled={pending}>
            {pending ? "Patientez…" : mode === "create" ? "Créer le compte" : "Se connecter"}
          </button>
        </form>
        <button
          type="button"
          className="mt-4 text-sm text-white/70 underline-offset-4 hover:text-white hover:underline"
          onClick={() => {
            setMode(mode === "create" ? "login" : "create")
            openedAtRef.current = Date.now()
            setError("")
          }}
        >
          {mode === "create" ? "Vous avez déjà un compte ? Connectez-vous." : "Pas encore de compte ? Créez-en un."}
        </button>
      </div>
    </div>
  )
}
