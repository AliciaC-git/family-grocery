import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { fmtDate, today, useRealtime } from '../lib'
import { CATEGORIES, ShoppingItem } from '../types'
import Filters from '../components/Filters'

type Draft = { name: string; quantity: string; category: string; notes: string }
const empty: Draft = { name: '', quantity: '', category: '', notes: '' }

function ItemForm({ initial, onSave, onCancel }: {
  initial: Draft; onSave: (d: Draft) => Promise<void>; onCancel?: () => void
}) {
  const [d, setD] = useState<Draft>(initial)
  const set = (k: keyof Draft) => (e: React.ChangeEvent<any>) => setD({ ...d, [k]: e.target.value })
  return (
    <form className="card" onSubmit={async e => { e.preventDefault(); await onSave(d); if (!onCancel) setD(empty) }}>
      <input placeholder="Product Name" value={d.name} onChange={set('name')} required />
      <div className="row">
        <input placeholder="Quantity" value={d.quantity} onChange={set('quantity')} />
        <select value={d.category} onChange={set('category')}>
          <option value="">Category</option>
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>
      <input placeholder="Notes" value={d.notes} onChange={set('notes')} />
      <div className="row">
        <button>{onCancel ? 'Save' : 'Add'}</button>
        {onCancel && <button type="button" className="ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}

export default function ShoppingList({ me }: { me: string }) {
  const [items, setItems] = useState<ShoppingItem[]>([])
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data } = await supabase.from('shopping_items').select('*').order('created_at', { ascending: false })
    setItems((data as ShoppingItem[]) ?? [])
  }, [])
  useEffect(() => { load() }, [load])
  useRealtime('shopping_items', load)

  const toFields = (d: Draft) => ({
    name: d.name.trim(), quantity: d.quantity.trim() || null,
    category: d.category || null, notes: d.notes.trim() || null,
  })

  async function add(d: Draft) {
    const { error } = await supabase.from('shopping_items').insert({ ...toFields(d), added_by: me })
    if (error) alert(error.message)
  }
  async function update(id: string, d: Draft) {
    const { error } = await supabase.from('shopping_items').update(toFields(d)).eq('id', id)
    if (error) alert(error.message)
    setEditing(null)
  }
  async function toggle(it: ShoppingItem) {
    await supabase.from('shopping_items').update({ checked: !it.checked }).eq('id', it.id)
  }
  async function remove(id: string) {
    if (confirm('Delete this product?')) await supabase.from('shopping_items').delete().eq('id', id)
  }

  async function moveToHistory() {
    const checked = items.filter(i => i.checked)
    if (!checked.length) return
    const date = prompt(`Move ${checked.length} purchased items to shopping history.\nShopping date (YYYY-MM-DD): `, today())
    if (!date) return
    const { data: trip, error } = await supabase.from('trips').insert({ trip_date: date }).select('id').single()
    if (error) return alert(error.message)
    const rows = checked.map(i => ({
      trip_id: trip.id, name: i.name, category: i.category,
      quantity: i.quantity, notes: i.notes, added_by: i.added_by,
    }))
    const { error: e2 } = await supabase.from('trip_items').insert(rows)
    if (e2) return alert(e2.message)
    await supabase.from('shopping_items').delete().in('id', checked.map(i => i.id))
  }

  const shown = items
    .filter(i => (!cat || i.category === cat) && i.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(a.checked) - Number(b.checked))
  const checkedCount = items.filter(i => i.checked).length

  return (
    <>
      <ItemForm initial={empty} onSave={add} />
      <Filters cat={cat} setCat={setCat} q={q} setQ={setQ} />
      {checkedCount > 0 && (
        <button className="full" onClick={moveToHistory}>✅ Move checked items to shopping history</button>
      )}
      {shown.length === 0 && <p className="muted center">The list is empty</p>}
      <ul className="list">
        {shown.map(it => editing === it.id ? (
          <li key={it.id}>
            <ItemForm
              initial={{ name: it.name, quantity: it.quantity ?? '', category: it.category ?? '', notes: it.notes ?? '' }}
              onSave={d => update(it.id, d)} onCancel={() => setEditing(null)} />
          </li>
        ) : (
          <li key={it.id} className={it.checked ? 'done' : ''}>
            <input type="checkbox" checked={it.checked} onChange={() => toggle(it)} />
            <div className="grow">
              <div><strong>{it.name}</strong> {it.quantity && <span className="tag">×{it.quantity}</span>} {it.category && <span className="tag">{it.category}</span>}</div>
              {it.notes && <div className="muted">{it.notes}</div>}
              <div className="muted small">{it.added_by} · {fmtDate(it.created_at)}</div>
            </div>
            <button className="ghost" onClick={() => setEditing(it.id)}>Edit</button>
            <button className="ghost danger" onClick={() => remove(it.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </>
  )
}
