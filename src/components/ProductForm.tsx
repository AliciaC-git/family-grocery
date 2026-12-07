import { useMemo, useState } from 'react'
import { supabase } from '../supabase'
import { today, imageUrl } from '../lib'
import { CATEGORIES, PricePoint, Product, catMeta } from '../types'

type Props = {
  product?: Product
  latest?: PricePoint
  onDone: (id: string) => void
  onCancel: () => void
}

export default function ProductForm({ product, latest, onDone, onCancel }: Props) {
  const [name, setName] = useState(product?.name ?? '')
  const [category, setCategory] = useState(product?.category ?? '')
  const [price, setPrice] = useState(latest ? String(latest.price) : '')
  const [quantity, setQuantity] = useState(product?.quantity ?? latest?.quantity ?? '')
  const [notes, setNotes] = useState(product?.notes ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      let image_path = product?.image_path ?? null
      if (file) {
        const ext = file.name.split('.').pop() || 'jpg'
        const path = `${crypto.randomUUID()}.${ext}`
        const { error } = await supabase.storage.from('product-images').upload(path, file)
        if (error) throw error
        image_path = path
      }
      const fields = {
        name: name.trim(), category: category || null,
        quantity: quantity.trim() || null, notes: notes.trim() || null, image_path,
      }
      let id = product?.id
      if (id) {
        const { error } = await supabase.from('products').update(fields).eq('id', id)
        if (error) throw error
      } else {
        const { data, error } = await supabase.from('products').insert(fields).select('id').single()
        if (error) throw error
        id = data.id as string
      }
      const p = parseFloat(price)
      const changed = !latest || latest.price !== p || (latest.quantity ?? '') !== quantity.trim()
      if (!isNaN(p) && changed) {
        const { error } = await supabase.from('price_history').insert({
          product_id: id, price: p, quantity: quantity.trim() || null,
          recorded_at: today(), source: 'manual',
        })
        if (error) throw error
      }
      onDone(id!)
    } catch (err: any) {
      alert(err.message ?? String(err))
    } finally {
      setBusy(false)
    }
  }

  const preview = useMemo(
    () => (file ? URL.createObjectURL(file) : imageUrl(product?.image_path ?? null)),
    [file, product?.image_path]
  )

  return (
    <form className="form" onSubmit={submit}>
      <label className="upload">
        {preview ? <img src={preview} alt="" /> : <span>📷<br />Add a photo</span>}
        <input type="file" accept="image/*" hidden onChange={e => setFile(e.target.files?.[0] ?? null)} />
      </label>
      <label className="field"><span>Product name</span>
        <input placeholder="e.g. Eggs" value={name} onChange={e => setName(e.target.value)} required />
      </label>
      <label className="field"><span>Category</span>
        <select value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">Select category</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{catMeta(c).emoji} {c}</option>)}
        </select>
      </label>
      <div className="two">
        <label className="field"><span>Price (RM)</span>
          <input type="number" inputMode="decimal" step="0.01" min="0" placeholder="0.00" value={price} onChange={e => setPrice(e.target.value)} />
        </label>
        <label className="field"><span>Per quantity</span>
          <input placeholder="e.g. 30s, 1kg" value={quantity} onChange={e => setQuantity(e.target.value)} />
        </label>
      </div>
      <label className="field"><span>Notes</span>
        <textarea placeholder="e.g. Grade A" value={notes} onChange={e => setNotes(e.target.value)} />
      </label>
      <div className="two">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
    </form>
  )
}
