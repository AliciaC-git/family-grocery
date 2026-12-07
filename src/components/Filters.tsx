import { CATEGORIES } from '../types'

type Props = { cat: string; setCat: (v: string) => void; q: string; setQ: (v: string) => void }

export default function Filters({ cat, setCat, q, setQ }: Props) {
  return (
    <div className="filters">
      <input placeholder="Filter by product name" value={q} onChange={e => setQ(e.target.value)} />
      <select value={cat} onChange={e => setCat(e.target.value)}>
        <option value="">All Categories</option>
        {CATEGORIES.map(c => <option key={c}>{c}</option>)}
      </select>
    </div>
  )
}
