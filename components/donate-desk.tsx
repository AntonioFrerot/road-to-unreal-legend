"use client"

import { QRCodeSVG } from "qrcode.react"
import { Check, Copy } from "lucide-react"
import { useEffect, useState } from "react"
import { loadStripe } from "@stripe/stripe-js"
import type { PublicAsset } from "@/lib/payments"
import { eurosToCents, formatEuro } from "@/lib/text"

const PRESETS = [5, 10, 20, 50, 100]

type WalletState = { apple: boolean; google: boolean; checked: boolean }

export function DonateDesk({
  stripeReady,
  webhookReady,
  publishableKey,
  paypalUrl,
  streamlabsUrl,
  streamelementsUrl,
  assets,
  cancelled,
}: {
  stripeReady: boolean
  webhookReady: boolean
  publishableKey: string | null
  paypalUrl: string | null
  streamlabsUrl: string | null
  streamelementsUrl: string | null
  assets: PublicAsset[]
  cancelled: boolean
}) {
  const [preset, setPreset] = useState<number | "custom">(10)
  const [custom, setCustom] = useState("")
  const [pseudo, setPseudo] = useState("")
  const [anonymous, setAnonymous] = useState(false)
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle")
  const [message, setMessage] = useState("")
  const [wallets, setWallets] = useState<WalletState>({ apple: false, google: false, checked: false })

  useEffect(() => {
    if (!publishableKey) return
    let cancel = false
    const detect = async () => {
      try {
        const stripe = await loadStripe(publishableKey)
        if (!stripe || cancel) {
          if (!cancel) setWallets({ apple: false, google: false, checked: true })
          return
        }
        const request = stripe.paymentRequest({
          country: "FR",
          currency: "eur",
          total: { label: "Contribution", amount: 100 },
        })
        const result = await request.canMakePayment()
        if (cancel) return
        setWallets({
          apple: Boolean(result?.applePay),
          google: Boolean(result?.googlePay),
          checked: true,
        })
      } catch {
        if (!cancel) setWallets({ apple: false, google: false, checked: true })
      }
    }
    void detect()
    return () => {
      cancel = true
    }
  }, [publishableKey])

  const amountCents = preset === "custom" ? eurosToCents(custom) : preset * 100

  async function pay() {
    if (!stripeReady || amountCents === null) {
      setStatus("error")
      setMessage("Indiquez un montant entre 1 € et 10 000 €.")
      return
    }
    setStatus("loading")
    setMessage("")
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountCents,
          displayName: anonymous ? "" : pseudo,
          anonymous,
        }),
      })
      const payload = (await response.json()) as { url?: string; error?: string }
      if (!response.ok || !payload.url) {
        setStatus("error")
        setMessage(payload.error ?? "Le paiement n’a pas pu être ouvert.")
        return
      }
      window.location.assign(payload.url)
    } catch {
      setStatus("error")
      setMessage("Connexion impossible. Réessayez.")
    }
  }

  return (
    <div className="space-y-8">
      {cancelled ? (
        <p className="glass-line rounded-2xl px-4 py-3 text-sm text-white/75" role="status">
          Paiement annulé. Aucun montant n’a été enregistré.
        </p>
      ) : null}

      <section id="carte" className="glass-line scroll-mt-28 rounded-[1.6rem] p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs tracking-[0.22em] text-electric uppercase">Carte et portefeuilles</p>
            <h2 className="font-display mt-2 text-4xl tracking-wide">STRIPE CHECKOUT</h2>
          </div>
          <p className="max-w-xs text-sm text-white/55">
            Les coordonnées bancaires sont saisies sur la page Stripe, jamais ici.
          </p>
        </div>

        {stripeReady ? (
          <div className="mt-6">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Montant">
              {PRESETS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className="chip"
                  data-active={preset === value}
                  onClick={() => setPreset(value)}
                >
                  {value} €
                </button>
              ))}
              <button
                type="button"
                className="chip"
                data-active={preset === "custom"}
                onClick={() => setPreset("custom")}
              >
                Autre
              </button>
            </div>
            {preset === "custom" ? (
              <label className="mt-4 block text-sm text-white/70">
                Montant en euros
                <input
                  className="field mt-2"
                  inputMode="decimal"
                  value={custom}
                  onChange={(event) => setCustom(event.target.value)}
                  placeholder="25"
                />
              </label>
            ) : null}
            <label className="mt-4 block text-sm text-white/70">
              Pseudo affiché
              <input
                className="field mt-2"
                value={pseudo}
                maxLength={24}
                disabled={anonymous}
                onChange={(event) => setPseudo(event.target.value)}
                placeholder="Votre pseudo"
              />
            </label>
            <label className="mt-4 flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="h-5 w-5 accent-violet"
                checked={anonymous}
                onChange={(event) => setAnonymous(event.target.checked)}
              />
              Rester anonyme
            </label>
            <p className="mt-2 text-sm text-white/50">
              Aucun nom civil ni adresse e-mail n’est publié. Un don anonyme n’est pas regroupé avec
              les autres.
            </p>
            {stripeReady && !webhookReady ? (
              <p className="mt-3 text-sm text-electric">
                La publication automatique au classement sera active une fois le webhook de paiement
                configuré.
              </p>
            ) : null}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button type="button" className="btn btn-primary" onClick={() => void pay()} disabled={status === "loading"}>
                {status === "loading" ? "Ouverture…" : `Payer ${amountCents ? formatEuro(amountCents) : ""}`.trim()}
              </button>
              <WalletButton
                label="Apple Pay"
                ready={stripeReady && wallets.apple}
                checked={wallets.checked}
                onClick={() => void pay()}
                disabled={status === "loading"}
              />
              <WalletButton
                label="Google Pay"
                ready={stripeReady && wallets.google}
                checked={wallets.checked}
                onClick={() => void pay()}
                disabled={status === "loading"}
              />
            </div>
            {wallets.checked ? (
              <p className="mt-4 text-sm text-white/55">
                {wallets.apple
                  ? "Apple Pay est disponible sur cet appareil."
                  : "Apple Pay est indisponible sur cet appareil."}{" "}
                {wallets.google
                  ? "Google Pay est disponible sur cet appareil."
                  : "Google Pay est indisponible sur cet appareil."}{" "}
                Lorsqu’ils sont pris en charge, ils s’affichent aussi sur la page sécurisée Stripe.
              </p>
            ) : (
              <p className="mt-4 text-sm text-white/45">Vérification d’Apple Pay et de Google Pay…</p>
            )}
            {message ? (
              <p className="mt-3 text-sm text-electric" role="alert">
                {message}
              </p>
            ) : null}
          </div>
        ) : (
          <>
            <span id="apple" className="sr-only" />
            <span id="google" className="sr-only" />
            <DisabledNote text="Carte bancaire, Apple Pay et Google Pay seront proposés dès que Stripe sera configuré." />
          </>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <ExternalMethod id="paypal" name="PayPal" text="Page de don PayPal de l’événement." href={paypalUrl} />
        <ExternalMethod id="streamlabs" name="Streamlabs" text="Page de dons Streamlabs." href={streamlabsUrl} />
        <ExternalMethod
          id="streamelements"
          name="StreamElements"
          text="Page de dons StreamElements."
          href={streamelementsUrl}
        />
      </div>

      <CryptoPanel assets={assets} />
    </div>
  )
}

function WalletButton({
  label,
  ready,
  checked,
  onClick,
  disabled,
}: {
  label: string
  ready: boolean
  checked: boolean
  onClick: () => void
  disabled: boolean
}) {
  if (!ready) {
    return (
      <span id={label === "Apple Pay" ? "apple" : "google"} className="btn btn-glass scroll-mt-28" aria-disabled="true">
        {label}
        <span className="sr-only">
          {checked ? "Indisponible sur cet appareil" : "Prochainement disponible"}
        </span>
      </span>
    )
  }
  return (
    <button
      id={label === "Apple Pay" ? "apple" : "google"}
      type="button"
      className="btn btn-glass scroll-mt-28"
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  )
}

function ExternalMethod({
  id,
  name,
  text,
  href,
}: {
  id: string
  name: string
  text: string
  href: string | null
}) {
  return (
    <article id={id} className="glass-line scroll-mt-28 flex flex-col justify-between gap-4 rounded-[1.4rem] p-5">
      <div>
        <h2 className="font-display text-3xl tracking-wide">{name.toUpperCase()}</h2>
        <p className="mt-2 text-sm text-white/60">{text}</p>
      </div>
      {href ? (
        <a className="btn btn-primary" href={href} target="_blank" rel="noopener noreferrer">
          Ouvrir {name}
        </a>
      ) : (
        <span className="text-xs tracking-[0.16em] text-white/40 uppercase">Prochainement disponible</span>
      )}
    </article>
  )
}

function DisabledNote({ text }: { text: string }) {
  return <p className="mt-5 text-sm text-white/60">{text}</p>
}

function CryptoPanel({ assets }: { assets: PublicAsset[] }) {
  const readyAssets = assets.filter((asset) => asset.ready)
  const [selected, setSelected] = useState(readyAssets[0]?.id ?? "")
  const current = readyAssets.find((asset) => asset.id === selected) ?? null

  return (
    <section id="crypto" className="glass-line scroll-mt-28 rounded-[1.6rem] p-5 sm:p-7">
      <p className="text-xs tracking-[0.22em] text-electric uppercase">Cryptomonnaies</p>
      <h2 className="font-display mt-2 text-4xl tracking-wide">TRANSFERT DIRECT</h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-amber-100/90">
        Vérifiez le réseau avant d’envoyer des fonds. Un transfert sur un mauvais réseau peut être
        définitivement perdu. Ce site ne demande jamais votre clé privée ni votre phrase de
        récupération.
      </p>
      <ul className="mt-5 flex flex-wrap gap-2">
        {assets.map((asset) => (
          <li key={asset.id}>
            {asset.ready ? (
              <button
                type="button"
                className="chip"
                data-active={asset.id === current?.id}
                onClick={() => setSelected(asset.id)}
              >
                {asset.symbol}
              </button>
            ) : (
              <span className="chip" aria-disabled="true">
                {asset.symbol} · bientôt
              </span>
            )}
          </li>
        ))}
      </ul>
      {current ? <AddressTicket asset={current} /> : (
        <p className="mt-6 text-sm text-white/60">Aucune adresse de réception n’est configurée.</p>
      )}
    </section>
  )
}

function AddressTicket({ asset }: { asset: PublicAsset }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(asset.address)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mt-6 grid items-center gap-6 md:grid-cols-[180px_1fr]">
      <div className="justify-self-start rounded-2xl bg-white p-3">
        <QRCodeSVG value={asset.address} size={156} bgColor="#ffffff" fgColor="#08080F" level="M" />
      </div>
      <div>
        <p className="text-lg">{asset.name}</p>
        <p className="mt-1 text-sm text-electric">Réseau : {asset.network}</p>
        <p className="mt-4 font-mono text-sm break-all text-white/85">{asset.address}</p>
        <button type="button" className="btn btn-glass mt-4" onClick={() => void copy()}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Adresse copiée" : "Copier l’adresse"}
        </button>
        <p className="sr-only" role="status">
          {copied ? "Adresse copiée" : ""}
        </p>
      </div>
    </div>
  )
}
