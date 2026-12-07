import { useState } from 'react'
import { supabase } from '../supabase'
import { today, imageUrl } from '../lib'
import { CATEGORIES, PricePoint, Product } from '../types'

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

  const preview = file ? URL.createObjectURL(file) : imageUrl(product?.image_path ?? null)

  return (
    <form className="card" onSubmit={submit}>
      <h3>{product ? 'Edit Product' : 'Add Product'}</h3>
      <input placeholder="Product Name" value={name} onChange={e => setName(e.target.value)} required />
      <select value={category} onChange={e => setCategory(e.target.value)}>
        <option value="">Select Category</option>
        {CATEGORIES.map(c => <option key={c}>{c}</option>)}
      </select>
      <div className="row">
        <input type="number" step="0.01" min="0" placeholder="Price (RM)" value={price} onChange={e => setPrice(e.target.value)} />
        <input placeholder="Quantity/Specifications (e.g., 30s, 1kg)" value={quantity} onChange={e => setQuantity(e.target.value)} />
      </div>
      <textarea placeholder="Notes (e.g., Grade A)" value={notes} onChange={e => setNotes(e.target.value)} />
      {preview && <img src={preview} className="thumb" alt="" />}
      <input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] ?? null)} />
      <div className="row">
        <button disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className="ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
