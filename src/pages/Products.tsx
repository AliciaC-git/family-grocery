import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { imageUrl, money, useRealtime } from '../lib'
import { PricePoint, Product } from '../types'
import Filters from '../components/Filters'
import ProductForm from '../components/ProductForm'

export default function Products() {
  const nav = useNavigate()
  const [products, setProducts] = useState<Product[]>([])
  const [latest, setLatest] = useState<Record<string, PricePoint>>({})
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)

  async function load() {
    const { data: p } = await supabase.from('products').select('*').order('name')
    const { data: h } = await supabase.from('price_history').select('*')
      .order('recorded_at', { ascending: false }).order('created_at', { ascending: false })
    const map: Record<string, PricePoint> = {}
    ;((h as PricePoint[]) ?? []).forEach(r => { if (!map[r.product_id]) map[r.product_id] = r })
    setProducts((p as Product[]) ?? []); setLatest(map)
  }
  useEffect(() => { load() }, [])
  useRealtime('products', load)
  useRealtime('price_history', load)

  const shown = products.filter(p =>
    (!cat || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <div className="row between">
        <h2>Product Library</h2>
        {!adding && <button onClick={() => setAdding(true)}>＋ Add Product</button>}
      </div>
      {adding && <ProductForm onDone={id => nav(`/products/${id}`)} onCancel={() => setAdding(false)} />}
      <Filters cat={cat} setCat={setCat} q={q} setQ={setQ} />
      {shown.length === 0 && <p className="muted center">No products available.</p>}
      <div className="grid">
        {shown.map(p => {
          const l = latest[p.id]
          const img = imageUrl(p.image_path)
          return (
            <Link key={p.id} to={`/products/${p.id}`} className="pcard">
              {img ? <img src={img} alt="" /> : <div className="noimg">📦</div>}
              <strong>{p.name}</strong>
              <span className="muted small">{p.category}</span>
              <span className="price">{money(l?.price)}</span>
              <span className="muted small">{l?.quantity ?? p.quantity ?? ''}</span>
            </Link>
          )
        })}
      </div>
    </>
  )
}
