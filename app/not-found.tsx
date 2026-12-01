import Link from "next/link"

export default function NotFound() {
  return (
    <section className="px-5 pt-36 pb-28 text-center">
      <p className="text-xs tracking-[0.24em] text-electric uppercase">404</p>
      <h1 className="font-display mt-3 text-6xl tracking-[0.04em]">PAGE INTROUVABLE</h1>
      <p className="mx-auto mt-4 max-w-md text-white/65">
        Cette adresse ne mène nulle part. Le live, lui, reste sur la route d’Unreal Legend.
      </p>
      <Link href="/" className="btn btn-primary mt-8">
        Retour à l’accueil
      </Link>
    </section>
  )
}
