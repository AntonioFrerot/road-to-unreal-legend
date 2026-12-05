import { Suspense } from "react"
import { connection } from "next/server"
import { PurchaseAlertOverlay } from "@/components/purchase-alert-overlay"

export const instant = false
export const dynamic = "force-dynamic"

export default function OverlayPage({
  searchParams,
}: {
  searchParams: Promise<{ key?: string }>
}) {
  return (
    <Suspense fallback={null}>
      <OverlayBody searchParams={searchParams} />
    </Suspense>
  )
}

async function OverlayBody({
  searchParams,
}: {
  searchParams: Promise<{ key?: string }>
}) {
  await connection()
  const params = await searchParams
  const key = typeof params.key === "string" ? params.key.trim() : ""
  return <PurchaseAlertOverlay overlayKey={key} />
}
