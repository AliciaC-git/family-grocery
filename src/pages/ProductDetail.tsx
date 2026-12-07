import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { fmtDate, imageUrl, money } from '../lib'
import { PricePoint, Product } from '../types'
import ProductForm from '../components/ProductForm'
import PriceChart from '../components/PriceChart'

export default function ProductDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const [product, setProduct] = useState<Product | null>(null)
  const [history, setHistory] = useState<PricePoint[]>([]) // oldest -> newest
  const [editing, setEditing] = useState(false)

  const load = useCallback(async () => {
    const { data: p } = await supabase.from('products').select('*').eq('id', id).single()
    const { data: h } = await supabase.from('price_history').select('*').eq('product_id', id)
      .order('recorded_at').order('created_at')
    setProduct(p as Product); setHistory((h as PricePoint[]) ?? [])
  }, [id])
  useEffect(() => { load() }, [load])

  async function remove() {
    if (!confirm('Delete this product and its price history?')) return
    await supabase.from('products').delete().eq('id', id)
    nav('/products')
  }

  if (!product) return <p className="center muted">Loading…</p>

  const latest = history[history.length - 1]
  const maxP = history.length ? history.reduce((a, b) => (b.price > a.price ? b : a)) : null
  const minP = history.length ? history.reduce((a, b) => (b.price < a.price ? b : a)) : null
  const img = imageUrl(product.image_path)

  if (editing)
    return <ProductForm product={product} latest={latest} onCancel={() => setEditing(false)}
      onDone={() => { setEditing(false); load() }} />

  return (
    <>
      <Link to="/products">‹ Back</Link>
      <div className="card">
        {img && <img src={img} className="hero" alt="" />}
        <h2>{product.name}</h2>
        <div className="muted">{product.category}</div>
        <div className="price big">{money(latest?.price)} <span className="muted small">/ {latest?.quantity ?? product.quantity ?? '—'}</span></div>
        {product.notes && <p>{product.notes}</p>}
        <div className="row">
          <button onClick={() => setEditing(true)}>Edit</button>
          <button className="ghost danger" onClick={remove}>Delete</button>
        </div>
      </div>

      <div className="card">
        <h3>Price History</h3>
        <PriceChart points={history.map(h => ({ date: h.recorded_at, price: Number(h.price) }))} />
        {maxP && minP && (
          <div className="row">
            <div className="stat"><span className="muted small">Highest Price</span><strong>{money(maxP.price)}</strong><span className="muted small">{fmtDate(maxP.recorded_at)}</span></div>
            <div className="stat"><span className="muted small">Lowest Price</span><strong>{money(minP.price)}</strong><span className="muted small">{fmtDate(minP.recorded_at)}</span></div>
          </div>
        )}
        <ul className="list">
          {[...history].reverse().map(h => (
            <li key={h.id}>
              <div className="grow">{fmtDate(h.recorded_at)} <span className="tag">{h.source === 'purchase' ? 'Purchase' : 'Manual'}</span></div>
              <span>{money(h.price)} / {h.quantity ?? '—'}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
