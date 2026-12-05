import { PurchaseAlertOverlay } from "@/components/purchase-alert-overlay"

export default async function OverlayPage({
  searchParams,
}: {
  searchParams: Promise<{ key?: string }>
}) {
  const params = await searchParams
  const key = typeof params.key === "string" ? params.key.trim() : ""
  return <PurchaseAlertOverlay overlayKey={key} />
}
