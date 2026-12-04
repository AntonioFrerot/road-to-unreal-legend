import type { Metadata } from "next"
import { Suspense } from "react"
import { AdminBoard } from "@/components/admin-board"

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
}

export default function AdminPage() {
  return (
    <article className="pt-28 pb-24">
      <Suspense fallback={<p className="px-5 text-center text-sm text-white/50">Chargement…</p>}>
        <AdminBoard />
      </Suspense>
    </article>
  )
}
