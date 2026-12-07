import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { ensureProduct, fmtDate, money } from '../lib'
import { Trip, TripItem, catMeta } from '../types'
import Sheet from '../components/Sheet'
import { IconBack, IconChevron, IconTrash } from '../components/Icons'

function Row({ item, date, onSaved }: { item: TripItem; date: string; onSaved: () => void }) {
  const [open, setOpen] = useState(false)
  const [price, setPrice] = useState(item.price != null ? String(item.price) : '')
  const [qty, setQty] = useState(item.quantity ?? '')
  const m = catMeta(item.category)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const p = price === '' ? null : parseFloat(price)
    const { error } = await supabase.from('trip_items')
      .update({ price: p, quantity: qty.trim() || null }).eq('id', item.id)
    if (error) return alert(error.message)
    if (p != null) {
      try {
        const productId = await ensureProduct(item.name, item.category)
        const { error: e2 } = await supabase.from('price_history').upsert({
          product_id: productId, price: p, quantity: qty.trim() || null,
          recorded_at: date, source: 'purchase', trip_item_id: item.id,
        }, { onConflict: 'trip_item_id' })
        if (e2) throw e2
      } catch (err: any) { alert(err.message) }
    }
    setOpen(false); onSaved()
  }

  return (
    <li>
      <button className="item rowbtn" onClick={() => setOpen(true)}>
        <span className={`emo t${m.tint}`}>{m.emoji}</span>
        <span className="grow">
          <span className="nm">{item.name}</span>
          <span className="note">Quantity: {item.quantity || '—'}</span>
        </span>
        {item.price == null
          ? <span className="pill warn">Add price</span>
          : <span className="pill ok">{money(item.price)}</span>}
        <IconChevron size={18} />
      </button>
      {open && (
        <Sheet title={item.name} onClose={() => setOpen(false)}>
          <form className="form" onSubmit={save}>
            <div className="two">
              <label className="field"><span>Price paid (RM)</span>
                <input type="number" inputMode="decimal" step="0.01" min="0" placeholder="0.00" value={price} onChange={e => setPrice(e.target.value)} autoFocus />
              </label>
              <label className="field"><span>Quantity</span>
                <input placeholder="e.g. 30s, 1kg" value={qty} onChange={e => setQty(e.target.value)} />
              </label>
            </div>
            <p className="hint">Saving also adds this price to the product's price history.</p>
            <div className="two">
              <button type="button" className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn">Save</button>
            </div>
          </form>
        </Sheet>
      )}
    </li>
  )
}

export default function HistoryDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const [trip, setTrip] = useState<Trip | null>(null)
  const [items, setItems] = useState<TripItem[]>([])

  const load = useCallback(async () => {
    const { data: t } = await supabase.from('trips').select('*').eq('id', id).single()
    const { data: i } = await supabase.from('trip_items').select('*').eq('trip_id', id).order('created_at')
    setTrip(t as Trip); setItems((i as TripItem[]) ?? [])
  }, [id])
  useEffect(() => { load() }, [load])

  async function removeTrip() {
    if (!confirm('Delete this whole shopping record? Its price records will be deleted too.')) return
    await supabase.from('trips').delete().eq('id', id)
    nav('/history')
  }

  if (!trip) return <p className="center muted">Loading…</p>
  const total = items.reduce((s, i) => s + (i.price ?? 0), 0)
  const missing = items.filter(i => i.price == null).length
  const weekday = new Date(trip.trip_date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' })

  return (
    <>
      <Link to="/history" className="back"><IconBack size={18} /> History</Link>
      <div className="pagehead">
        <div>
          <h1>{fmtDate(trip.trip_date)}</h1>
          <p className="sub">{weekday} grocery run</p>
        </div>
      </div>

      <div className="stats three">
        <div className="stat t1"><span>Total</span><strong>{money(total)}</strong></div>
        <div className="stat t2"><span>Items</span><strong>{items.length}</strong></div>
        <div className={'stat ' + (missing ? 'warnbg' : 't0')}><span>Missing prices</span><strong>{missing ? missing : 'None 🎉'}</strong></div>
      </div>
      <p className="hint">Tap an item to fill in what you paid.</p>

      <ul className="items">
        {items.map(it => <Row key={it.id + it.price + it.quantity} item={it} date={trip.trip_date} onSaved={load} />)}
      </ul>
      <button className="btn ghost danger delbtn" onClick={removeTrip}><IconTrash size={18} /> Delete this record</button>
    </>
  )
}
