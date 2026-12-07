import { CATEGORIES, catMeta } from '../types'
import { IconClose, IconSearch } from './Icons'

type Props = { cat: string; setCat: (v: string) => void; q: string; setQ: (v: string) => void }

export default function Filters({ cat, setCat, q, setQ }: Props) {
  return (
    <div className="filters">
      <label className="search">
        <IconSearch size={18} />
        <input placeholder="Search by product name" value={q} onChange={e => setQ(e.target.value)} />
        {q && <button type="button" className="clear" onClick={() => setQ('')} aria-label="Clear search"><IconClose size={16} /></button>}
      </label>
      <div className="chips">
        <button type="button" className={'chip' + (cat === '' ? ' on' : '')} onClick={() => setCat('')}>All</button>
        {CATEGORIES.map(c => (
          <button type="button" key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(cat === c ? '' : c)}>
            {catMeta(c).emoji} {c}
          </button>
        ))}
      </div>
    </div>
  )
}
