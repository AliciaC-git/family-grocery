import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { ensureProduct, fmtDate, money } from '../lib'
import { Trip, TripItem } from '../types'

function Row({ item, date, onSaved }: { item: TripItem; date: string; onSaved: () => void }) {
  const [open, setOpen] = useState(false)
  const [price, setPrice] = useState(item.price != null ? String(item.price) : '')
  const [qty, setQty] = useState(item.quantity ?? '')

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
    <li className="col">
      <div className="rowfull" onClick={() => setOpen(!open)}>
        <div className="grow">
          <strong>{item.name}</strong>
          <div className="muted small">Quantity: {item.quantity || '—'}</div>
        </div>
        <span className={item.price == null ? 'warn' : ''}>{item.price == null ? 'Click to fill price' : money(item.price)}</span>
      </div>
      {open && (
        <form className="row" onSubmit={save}>
          <input type="number" step="0.01" min="0" placeholder="Price (RM)" value={price} onChange={e => setPrice(e.target.value)} autoFocus />
          <input placeholder="Quantity" value={qty} onChange={e => setQty(e.target.value)} />
          <button>Save</button>
        </form>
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
    if (!confirm('删除整次购物记录？（相关价格记录也会删除）')) return
    await supabase.from('trips').delete().eq('id', id)
    nav('/history')
  }

  if (!trip) return <p className="center muted">Loading…</p>
  const total = items.reduce((s, i) => s + (i.price ?? 0), 0)

  return (
    <>
      <Link to="/history">‹ Back</Link>
      <h2>{fmtDate(trip.trip_date)}</h2>
      <p className="muted">Total: {money(total)} (Click items to fill prices)</p>
      <ul className="list">
        {items.map(it => <Row key={it.id + it.price + it.quantity} item={it} date={trip.trip_date} onSaved={load} />)}
      </ul>
      <button className="ghost danger" onClick={removeTrip}>Delete this record</button>
    </>
  )
}
