import { sabotageTiers } from "@/config/sabotage"
import { formatEuro } from "@/lib/text"

export function SabotageScale() {
  const tiers = sabotageTiers
    .filter(
      (tier) =>
        tier.id.trim().length > 0 &&
        tier.title.trim().length > 0 &&
        tier.consequence.trim().length > 0 &&
        Number.isInteger(tier.minAmountCents) &&
        tier.minAmountCents > 0,
    )
    .sort((a, b) => a.minAmountCents - b.minAmountCents)

  return (
    <section className="glass-line rounded-[1.6rem] p-5 sm:p-7">
      <p className="text-xs tracking-[0.22em] text-electric uppercase">Barème</p>
      <h2 className="font-display mt-2 text-4xl tracking-wide">RÈGLES DE SABOTAGE</h2>
      {tiers.length === 0 ? (
        <p className="mt-4 text-white/72">Les règles de sabotage seront annoncées prochainement.</p>
      ) : (
        <ol className="mt-6 divide-y divide-white/10">
          {tiers.map((tier) => (
            <li key={tier.id} className="grid gap-2 py-4 sm:grid-cols-[9rem_1fr] sm:gap-6">
              <p className="font-display text-3xl text-electric">{formatEuro(tier.minAmountCents)}</p>
              <div>
                <p className="text-lg">{tier.title}</p>
                <p className="mt-1 text-sm text-white/62">{tier.consequence}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
