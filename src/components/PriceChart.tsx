import { fmtDate } from '../lib'

type P = { date: string; price: number }

export default function PriceChart({ points }: { points: P[] }) {
  if (points.length === 0) return <p className="muted">No price records yet.</p>
  const W = 360, H = 190, pad = { l: 46, r: 16, t: 14, b: 30 }
  const prices = points.map(p => p.price)
  let min = Math.min(...prices), max = Math.max(...prices)
  if (min === max) { min -= 1; max += 1 }
  const x = (i: number) =>
    points.length === 1 ? (W + pad.l - pad.r) / 2 : pad.l + (i * (W - pad.l - pad.r)) / (points.length - 1)
  const y = (v: number) => pad.t + ((max - v) / (max - min)) * (H - pad.t - pad.b)
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.price)}`).join(' ')
  const area = `${path} L${x(points.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Price trend chart">
      {[max, (max + min) / 2, min].map((v, i) => (
        <g key={i}>
          <line className="grid" x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} />
          <text className="axis" x={pad.l - 8} y={y(v) + 4} textAnchor="end">{v.toFixed(2)}</text>
        </g>
      ))}
      {points.length > 1 && <path className="area" d={area} />}
      <path className="ln" d={path} />
      {points.map((p, i) => (
        <circle key={i} className="dot" cx={x(i)} cy={y(p.price)} r="5">
          <title>{fmtDate(p.date)}: RM {p.price.toFixed(2)}</title>
        </circle>
      ))}
      <text className="axis" x={pad.l} y={H - 8}>{fmtDate(points[0].date)}</text>
      {points.length > 1 && (
        <text className="axis" x={W - pad.r} y={H - 8} textAnchor="end">{fmtDate(points[points.length - 1].date)}</text>
      )}
    </svg>
  )
}
