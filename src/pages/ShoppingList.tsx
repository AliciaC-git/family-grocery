import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase'
import { fmtDate, today, useRealtime } from '../lib'
import { CATEGORIES, ShoppingItem, catMeta, catOrder } from '../types'
import Filters from '../components/Filters'
import Sheet from '../components/Sheet'
import { IconCheck, IconEdit, IconPlus, IconTrash } from '../components/Icons'

type Draft = { name: string; quantity: string; category: string; notes: string }
const empty: Draft = { name: '', quantity: '', category: '', notes: '' }

function ItemForm({ initial, editing, onSave, onCancel }: {
  initial: Draft; editing: boolean; onSave: (d: Draft) => Promise<void>; onCancel: () => void
}) {
  const [d, setD] = useState<Draft>(initial)
  const set = (k: keyof Draft) => (e: React.ChangeEvent<any>) => setD({ ...d, [k]: e.target.value })
  return (
    <form className="form" onSubmit={async e => { e.preventDefault(); await onSave(d) }}>
      <label className="field"><span>Product name</span>
        <input placeholder="e.g. Eggs" value={d.name} onChange={set('name')} required autoFocus />
      </label>
      <div className="two">
        <label className="field"><span>Quantity</span>
          <input placeholder="e.g. 2, 1kg" value={d.quantity} onChange={set('quantity')} />
        </label>
        <label className="field"><span>Category</span>
          <select value={d.category} onChange={set('category')}>
            <option value="">Select</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{catMeta(c).emoji} {c}</option>)}
          </select>
        </label>
      </div>
      <label className="field"><span>Notes</span>
        <input placeholder="e.g. Grade A, the big pack" value={d.notes} onChange={set('notes')} />
      </label>
      <div className="two">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <button className="btn">{editing ? 'Save' : 'Add to list'}</button>
      </div>
    </form>
  )
}

function ItemRow({ it, onToggle, onEdit, onRemove }: {
  it: ShoppingItem; onToggle: () => void; onEdit: () => void; onRemove: () => void
}) {
  return (
    <li className={'item' + (it.checked ? ' done' : '')}>
      <button className="check" aria-pressed={it.checked} aria-label={it.checked ? 'Uncheck' : 'Check'} onClick={onToggle}>
        <IconCheck size={16} />
      </button>
      <div className="grow">
        <div className="itemname">
          <span className="nm">{it.name}</span>
          {it.quantity && <span className="qty">{/^\d+$/.test(it.quantity.trim()) ? `×${it.quantity.trim()}` : it.quantity}</span>}
        </div>
        {it.notes && <div className="note">{it.notes}</div>}
        <div className="meta">Added by {it.added_by ?? 'someone'} on {fmtDate(it.created_at)}</div>
      </div>
      <button className="icon" onClick={onEdit} aria-label="Edit"><IconEdit size={18} /></button>
      <button className="icon danger" onClick={onRemove} aria-label="Delete"><IconTrash size={18} /></button>
    </li>
  )
}

export default function ShoppingList({ me }: { me: string }) {
  const [items, setItems] = useState<ShoppingItem[]>([])
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [sheet, setSheet] = useState<null | { item?: ShoppingItem }>(null)
  const [moving, setMoving] = useState(false)
  const [date, setDate] = useState(today())

  const pending = useRef(0) // in-flight local changes; skip reloads meanwhile so the UI doesn't flicker back
  const load = useCallback(async () => {
    if (pending.current > 0) return
    const { data } = await supabase.from('shopping_items').select('*').order('created_at', { ascending: false })
    setItems((data as ShoppingItem[]) ?? [])
  }, [])
  useEffect(() => { load() }, [load])
  useRealtime('shopping_items', load)

  const toFields = (d: Draft) => ({
    name: d.name.trim(), quantity: d.quantity.trim() || null,
    category: d.category || null, notes: d.notes.trim() || null,
  })

  async function save(d: Draft) {
    const item = sheet?.item
    const { error } = item
      ? await supabase.from('shopping_items').update(toFields(d)).eq('id', item.id)
      : await supabase.from('shopping_items').insert({ ...toFields(d), added_by: me })
    if (error) return alert(error.message)
    setSheet(null)
  }
  async function toggle(it: ShoppingItem) {
    const next = !it.checked
    setItems(prev => prev.map(i => (i.id === it.id ? { ...i, checked: next } : i))) // instant
    pending.current++
    const { error } = await supabase.from('shopping_items').update({ checked: next }).eq('id', it.id)
    pending.current--
    if (error) {
      setItems(prev => prev.map(i => (i.id === it.id ? { ...i, checked: it.checked } : i)))
      alert(error.message)
    }
    load()
  }
  async function remove(id: string) {
    if (!confirm('Delete this item?')) return
    const backup = items
    setItems(prev => prev.filter(i => i.id !== id)) // instant
    pending.current++
    const { error } = await supabase.from('shopping_items').delete().eq('id', id)
    pending.current--
    if (error) { setItems(backup); alert(error.message) }
    load()
  }

  const checked = items.filter(i => i.checked)

  async function moveToHistory() {
    if (!checked.length || !date) return
    // Reuse the trip for this date if one already exists, so the same day stays in one record
    const { data: existing, error: e0 } = await supabase.from('trips').select('id').eq('trip_date', date)
      .order('created_at').limit(1)
    if (e0) return alert(e0.message)
    let tripId = existing?.[0]?.id as string | undefined
    if (!tripId) {
      const { data: trip, error } = await supabase.from('trips').insert({ trip_date: date }).select('id').single()
      if (error) return alert(error.message)
      tripId = trip.id as string
    }
    const rows = checked.map(i => ({
      trip_id: tripId, name: i.name, category: i.category,
      quantity: i.quantity, notes: i.notes, added_by: i.added_by,
    }))
    const { error: e2 } = await supabase.from('trip_items').insert(rows)
    if (e2) return alert(e2.message)
    await supabase.from('shopping_items').delete().in('id', checked.map(i => i.id))
    setMoving(false)
    load()
  }

  const shown = items.filter(i => (!cat || i.category === cat) && i.name.toLowerCase().includes(q.toLowerCase()))
  const todo = shown.filter(i => !i.checked)
  const basket = shown.filter(i => i.checked)
  const groups = Object.entries(
    todo.reduce<Record<string, ShoppingItem[]>>((m, i) => {
      const k = catMeta(i.category).name
      ;(m[k] = m[k] || []).push(i)
      return m
    }, {})
  ).sort((a, b) => catOrder(a[0]) - catOrder(b[0]))

  const toBuy = items.length - checked.length
  const pct = items.length ? Math.round((checked.length / items.length) * 100) : 0
  const rowProps = (it: ShoppingItem) => ({
    it, onToggle: () => toggle(it), onEdit: () => setSheet({ item: it }), onRemove: () => remove(it.id),
  })

  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Shopping list</h1>
          <p className="sub">
            {items.length === 0 ? 'Nothing here yet' : `${toBuy} to buy${checked.length ? `, ${checked.length} in the basket` : ''}`}
          </p>
        </div>
        <button className="btn desk-only" onClick={() => setSheet({})}><IconPlus size={18} /> Add item</button>
      </div>
      {items.length > 0 && <div className="progress" aria-label={`${pct}% done`}><i style={{ width: `${pct}%` }} /></div>}

      <Filters cat={cat} setCat={setCat} q={q} setQ={setQ} />

      {items.length === 0 && (
        <div className="empty"><div>🧺</div><strong>Your basket is empty</strong><p>Tap the ＋ button to add the first thing.</p></div>
      )}
      {items.length > 0 && shown.length === 0 && (
        <div className="empty"><div>🔍</div><strong>Nothing matches</strong><p>Try another word or category.</p></div>
      )}

      {groups.map(([name, list]) => {
        const m = catMeta(name)
        return (
          <section key={name}>
            <h2 className="grouphead"><span className={`emo t${m.tint}`}>{m.emoji}</span>{name}<span className="count">{list.length}</span></h2>
            <ul className="items">{list.map(it => <ItemRow key={it.id} {...rowProps(it)} />)}</ul>
          </section>
        )
      })}

      {basket.length > 0 && (
        <section>
          <h2 className="grouphead"><span className="emo t1">🧺</span>In the basket<span className="count">{basket.length}</span></h2>
          <ul className="items">{basket.map(it => <ItemRow key={it.id} {...rowProps(it)} />)}</ul>
        </section>
      )}

      {checked.length > 0 && (
        <div className="basketbar">
          <span>🧺 {checked.length} in the basket</span>
          <button className="btn" onClick={() => { setDate(today()); setMoving(true) }}>Move to history</button>
        </div>
      )}
      <button className={'fab' + (checked.length ? ' up' : '')} onClick={() => setSheet({})} aria-label="Add item"><IconPlus size={28} /></button>

      {sheet && (
        <Sheet title={sheet.item ? 'Edit item' : 'Add item'} onClose={() => setSheet(null)}>
          <ItemForm editing={!!sheet.item} onCancel={() => setSheet(null)} onSave={save}
            initial={sheet.item
              ? { name: sheet.item.name, quantity: sheet.item.quantity ?? '', category: sheet.item.category ?? '', notes: sheet.item.notes ?? '' }
              : empty} />
        </Sheet>
      )}

      {moving && (
        <Sheet title="Done shopping?" onClose={() => setMoving(false)}>
          <form className="form" onSubmit={e => { e.preventDefault(); moveToHistory() }}>
            <p className="muted">Move these {checked.length} purchased {checked.length === 1 ? 'item' : 'items'} to Shopping History:</p>
            <ul className="buylist">
              {checked.map(i => <li key={i.id}>{catMeta(i.category).emoji} {i.name}</li>)}
            </ul>
            <label className="field"><span>Shopping date</span>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} required />
            </label>
            <div className="two">
              <button type="button" className="btn ghost" onClick={() => setMoving(false)}>Cancel</button>
              <button className="btn">Move items</button>
            </div>
          </form>
        </Sheet>
      )}
    </>
  )
}
