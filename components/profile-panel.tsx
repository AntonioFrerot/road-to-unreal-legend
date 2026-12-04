"use client"

import { useEffect, useState, type FormEvent } from "react"
import { useAccount } from "@/components/account-provider"
import { Container } from "@/components/ui"
import { JetonAmount } from "@/components/jeton-amount"
import type { PublicAccount } from "@/lib/public-account"

async function preparePhoto(file: File) {
  if (file.type === "image/gif" && file.size <= 4_000_000) return file
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) {
    bitmap.close()
    return file
  }
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86))
  if (!blob) return file
  return new File([blob], "avatar.jpg", { type: "image/jpeg" })
}

export function ProfilePanel() {
  const { account, ready, refresh, replaceAccount, openAuth } = useAccount()
  const [pseudo, setPseudo] = useState("")
  const [email, setEmail] = useState("")
  const [currentPassword, setCurrentPassword] = useState("")
  const [password, setPassword] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [photoVersion, setPhotoVersion] = useState(0)
  const [preview, setPreview] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (account?.email) setEmail(account.email)
  }, [account?.email])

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

  async function send(url: string, body: FormData | Record<string, string>, success: string) {
    setMessage("")
    setError("")
    setBusy(true)
    try {
      const response = await fetch(url, body instanceof FormData ? { method: "POST", body } : {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const payload = (await response.json()) as { account?: PublicAccount; error?: string }
      if (!response.ok || !payload.account) {
        setError(payload.error || "La modification a échoué. Réessayez.")
        return false
      }
      replaceAccount(payload.account)
      setPhotoVersion(Date.now())
      setMessage(success)
      setPassword("")
      setCurrentPassword("")
      setPseudo("")
      void refresh()
      return true
    } catch {
      setError("La modification a échoué. Réessayez.")
      return false
    } finally {
      setBusy(false)
    }
  }

  async function changePseudo(event: FormEvent) {
    event.preventDefault()
    await send("/api/accounts", { pseudo }, "Pseudo enregistré.")
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault()
    await send("/api/accounts", { currentPassword, password }, "Mot de passe enregistré.")
  }

  async function changeEmail(event: FormEvent) {
    event.preventDefault()
    await send("/api/accounts", { email }, "Adresse e-mail enregistrée.")
  }

  async function changePhoto(file: File) {
    setMessage("")
    setError("")
    let prepared: File
    try {
      prepared = await preparePhoto(file)
    } catch {
      setError("Utilisez une image JPG, PNG, WEBP ou GIF.")
      return
    }
    const local = URL.createObjectURL(prepared)
    setPreview(local)
    const form = new FormData()
    form.set("photo", prepared)
    const saved = await send("/api/accounts/avatar", form, "Photo enregistrée.")
    if (!saved) setPreview("")
  }

  async function logout() {
    await fetch("/api/accounts", { method: "DELETE" })
    await refresh()
  }

  return (
    <Container className="max-w-xl">
      <p className="text-xs tracking-[0.22em] text-electric uppercase">
        Solde <JetonAmount count={account.balanceCents} />
      </p>
      <h1 className="font-display mt-3 text-5xl tracking-[0.04em]">MON PROFIL</h1>
      <div className="mt-8 flex items-center gap-4">
        {preview || account.hasAvatar ? (
          <img src={preview || `/api/avatars/${account.id}?v=${photoVersion}`} alt="" className="h-24 w-24 rounded-full object-cover" />
        ) : (
          <span className="grid h-24 w-24 place-items-center rounded-full bg-white/10 font-display text-4xl">
            {account.pseudo.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div>
          <p className="text-2xl">{account.pseudo}</p>
          <label className="header-account mt-3 cursor-pointer">
            Importer une image
            <input
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ""
                if (file) void changePhoto(file)
              }}
            />
          </label>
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
        <button type="submit" className="btn btn-quiet mt-3 min-h-10 px-4" disabled={busy}>
          {account.email ? "Changer l’adresse e-mail" : "Ajouter l’adresse e-mail"}
        </button>
      </form>

      <form className="mt-8" onSubmit={changePseudo}>
        <label className="block text-sm text-white/70">
          Nouveau pseudo
          <input className="field mt-2" maxLength={24} value={pseudo} onChange={(event) => setPseudo(event.target.value)} required />
        </label>
        <button type="submit" className="btn btn-quiet mt-3 min-h-10 px-4" disabled={busy}>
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
        <button type="submit" className="btn btn-quiet mt-3 min-h-10 px-4" disabled={busy}>
          Changer le mot de passe
        </button>
      </form>

      {message ? <p className="mt-6 text-white">{message}</p> : null}
      {error ? <p className="mt-6 text-rose-300">{error}</p> : null}

      <button type="button" className="btn btn-quiet mt-8 min-h-10 px-4" onClick={() => void logout()}>
        Se déconnecter
      </button>
    </Container>
  )
}
