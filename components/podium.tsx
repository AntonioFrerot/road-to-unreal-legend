import type { RankedDonor } from "@/lib/ranking"
import { formatEuro } from "@/lib/text"

const PLACES = [
  { place: 1, tone: "gold", label: "1re place", order: "md:col-start-2" },
  { place: 2, tone: "silver", label: "2e place", order: "md:col-start-1" },
  { place: 3, tone: "bronze", label: "3e place", order: "md:col-start-3" },
] as const

export function Podium({ leaders, ready }: { leaders: RankedDonor[]; ready: boolean }) {
  return (
    <div className="grid items-end gap-4 md:grid-cols-3">
      {PLACES.map((slot) => {
        const donor = leaders[slot.place - 1]
        return (
          <article
            key={slot.place}
            data-tone={slot.tone}
            className={`pedestal rounded-[1.4rem] p-5 ${slot.order} ${slot.place === 1 ? "min-h-72" : "min-h-60 md:mb-0"}`}
          >
            <p className="relative text-xs tracking-[0.22em] text-white/55 uppercase">{slot.label}</p>
            <p className="font-display relative mt-8 text-5xl tracking-wide">
              {ready ? (donor ? donor.position : "—") : "—"}
            </p>
            <p className="relative mt-4 truncate text-lg">
              {ready && donor ? donor.name : ready ? "En attente" : "Données indisponibles"}
            </p>
            <p className="relative mt-1 text-electric">
              {ready && donor ? formatEuro(donor.amountCents) : "—"}
            </p>
          </article>
        )
      })}
    </div>
  )
}
