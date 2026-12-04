"use client"

import { useRef, useState, type FormEvent } from "react"
import { useAccount } from "@/components/account-provider"
import { Container } from "@/components/ui"
import { formatEuro } from "@/lib/text"
import type { PublicAccount } from "@/lib/public-account"

export function ProfilePanel() {
  const { account, ready, refresh, openAuth } = useAccount()
  const photoRef = useRef<HTMLInputElement>(null)
  const [pseudo, setPseudo] = useState("")
  const [email, setEmail] = useState("")
  const [currentPassword, setCurrentPassword] = useState("")
  const [password, setPassword] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [photoVersion, setPhotoVersion] = useState(0)

  if (!ready) return <Container><p className="text-white/60">Chargement du profil…</p></Container>
  if (!account) {
    return (
      <Container className="max-w-xl">
        <h1 className="font-display text-5xl tracking-[0.04em]">MON PROFIL</h1>
        <p className="mt-4 text-white/70">Connectez-vous pour voir votre profil.</p>
        <button type="button" className="btn btn-primary mt-6" onClick={() => openAuth()}>
          Créer un compte
        </button>
      </Container>
    )
  }

  async function send(url: string, body: FormData | Record<string, string>) {
    setMessage("")
    setError("")
    const response = await fetch(url, body instanceof FormData ? { method: "POST", body } : {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const payload = (await response.json()) as { account?: PublicAccount; error?: string }
    if (!response.ok) {
      setError(payload.error || "La modification a échoué. Réessayez.")
      return
    }
    await refresh()
    setMessage("Modification enregistrée.")
    setPassword("")
    setCurrentPassword("")
    setPhotoVersion(Date.now())
  }

  async function changePseudo(event: FormEvent) {
    event.preventDefault()
    await send("/api/accounts", { pseudo })
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault()
    await send("/api/accounts", { currentPassword, password })
  }

  async function changeEmail(event: FormEvent) {
    event.preventDefault()
    await send("/api/accounts", { email })
  }

  async function changePhoto(file: File) {
    const form = new FormData()
    form.set("photo", file)
    await send("/api/accounts/avatar", form)
  }

  async function logout() {
    await fetch("/api/accounts", { method: "DELETE" })
    await refresh()
  }

  return (
    <Container className="max-w-xl">
      <p className="text-xs tracking-[0.22em] text-electric uppercase">Solde {formatEuro(account.balanceCents)}</p>
      <h1 className="font-display mt-3 text-5xl tracking-[0.04em]">MON PROFIL</h1>
      <div className="mt-8 flex items-center gap-4">
        {account.hasAvatar ? (
          <img src={`/api/avatars/${account.id}?v=${photoVersion}`} alt="" className="h-24 w-24 rounded-full object-cover" />
        ) : (
          <span className="grid h-24 w-24 place-items-center rounded-full bg-white/10 font-display text-4xl">
            {account.pseudo.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div>
          <p className="text-2xl">{account.pseudo}</p>
          <input
            ref={photoRef}
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (file) void changePhoto(file)
            }}
          />
          <button type="button" className="header-account mt-3" onClick={() => photoRef.current?.click()}>
            Importer une image
          </button>
        </div>
      </div>

      <form className="mt-8" onSubmit={changeEmail}>
        <label className="block text-sm text-white/70">
          Adresse e-mail
          <input
            className="field mt-2"
            type="email"
            autoComplete="email"
            value={email}
            placeholder={account.email ?? "Ajouter une adresse e-mail"}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        {account.email ? <p className="mt-2 text-sm text-white/55">Adresse actuelle : {account.email}</p> : null}
        <button type="submit" className="btn btn-quiet mt-3 min-h-10 px-4">
          {account.email ? "Changer l’adresse e-mail" : "Ajouter l’adresse e-mail"}
        </button>
      </form>

      <form className="mt-8" onSubmit={changePseudo}>
        <label className="block text-sm text-white/70">
          Nouveau pseudo
          <input className="field mt-2" maxLength={24} value={pseudo} onChange={(event) => setPseudo(event.target.value)} required />
        </label>
        <button type="submit" className="btn btn-quiet mt-3 min-h-10 px-4">
          Changer le pseudo
        </button>
      </form>

      <form className="mt-8" onSubmit={changePassword}>
        <label className="block text-sm text-white/70">
          Mot de passe actuel
          <input className="field mt-2" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
        </label>
        <label className="mt-4 block text-sm text-white/70">
          Nouveau mot de passe
          <input className="field mt-2" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        <button type="submit" className="btn btn-quiet mt-3 min-h-10 px-4">
          Changer le mot de passe
        </button>
      </form>

      {message ? <p className="mt-6 text-white">{message}</p> : null}
      {error ? <p className="mt-6 text-white">{error}</p> : null}

      <button type="button" className="btn btn-quiet mt-8 min-h-10 px-4" onClick={() => void logout()}>
        Se déconnecter
      </button>
    </Container>
  )
}
