import type { ChartPoint } from "@/lib/ranking"
import { formatEuro } from "@/lib/text"

export function DonationChart({ points }: { points: ChartPoint[] }) {
  if (points.length < 2) {
    return (
      <p className="text-white/60">
        Le graphique apparaîtra lorsqu’au moins deux jours de dons confirmés seront enregistrés.
      </p>
    )
  }

  const width = 720
  const height = 260
  const pad = { top: 18, right: 12, bottom: 36, left: 12 }
  const max = Math.max(...points.map((point) => point.cents), 1)
  const innerWidth = width - pad.left - pad.right
  const innerHeight = height - pad.top - pad.bottom
  const step = points.length === 1 ? 0 : innerWidth / (points.length - 1)
  const coords = points.map((point, index) => {
    const x = pad.left + index * step
    const y = pad.top + innerHeight - (point.cents / max) * innerHeight
    return { ...point, x, y }
  })
  const line = coords.map((point) => `${point.x},${point.y}`).join(" ")
  const area = `${pad.left},${pad.top + innerHeight} ${line} ${coords.at(-1)?.x ?? pad.left},${pad.top + innerHeight}`

  return (
    <figure>
      <figcaption className="mb-4 text-sm tracking-[0.16em] text-white/50 uppercase">
        Évolution des dons confirmés
      </figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Graphique cumulé des dons confirmés">
        <defs>
          <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A855F7" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#area-fill)" />
        <polyline points={line} fill="none" stroke="#38BDF8" strokeWidth="2.5" />
        {coords.map((point) => (
          <g key={point.day}>
            <circle cx={point.x} cy={point.y} r="4" fill="#FFFFFF" />
            <text x={point.x} y={height - 10} textAnchor="middle" fill="rgba(255,255,255,0.62)" fontSize="12">
              {point.label}
            </text>
            <title>
              {point.label} · {formatEuro(point.cents)}
            </title>
          </g>
        ))}
      </svg>
    </figure>
  )
}
