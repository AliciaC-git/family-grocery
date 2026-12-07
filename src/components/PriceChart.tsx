import { fmtDate } from '../lib'

type P = { date: string; price: number }

export default function PriceChart({ points }: { points: P[] }) {
  if (points.length === 0) return <p className="muted">No price history available.</p>
  const W = 320, H = 160, pad = { l: 40, r: 12, t: 12, b: 24 }
  const prices = points.map(p => p.price)
  let min = Math.min(...prices), max = Math.max(...prices)
  if (min === max) { min -= 1; max += 1 }
  const x = (i: number) =>
    points.length === 1 ? (W + pad.l - pad.r) / 2 : pad.l + (i * (W - pad.l - pad.r)) / (points.length - 1)
  const y = (v: number) => pad.t + ((max - v) / (max - min)) * (H - pad.t - pad.b)
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.price)}`).join(' ')

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart">
      {[max, (max + min) / 2, min].map((v, i) => (
        <g key={i}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="#e5e7eb" />
          <text x={pad.l - 4} y={y(v) + 4} fontSize="10" textAnchor="end" fill="#6b7280">{v.toFixed(2)}</text>
        </g>
      ))}
      <path d={path} fill="none" stroke="#16a34a" strokeWidth="2" />
      {points.map((p, i) => (
        <circle key={i} cx={x(i)} cy={y(p.price)} r="3.5" fill="#16a34a">
          <title>{fmtDate(p.date)}: RM {p.price.toFixed(2)}</title>
        </circle>
      ))}
      <text x={pad.l} y={H - 6} fontSize="10" fill="#6b7280">{fmtDate(points[0].date)}</text>
      {points.length > 1 && (
        <text x={W - pad.r} y={H - 6} fontSize="10" textAnchor="end" fill="#6b7280">
          {fmtDate(points[points.length - 1].date)}
        </text>
      )}
    </svg>
  )
}
