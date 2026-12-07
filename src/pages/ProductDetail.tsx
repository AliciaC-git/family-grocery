import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { fmtDate, imageUrl, money } from '../lib'
import { PricePoint, Product, catMeta } from '../types'
import ProductForm from '../components/ProductForm'
import PriceChart from '../components/PriceChart'
import Sheet from '../components/Sheet'
import { IconBack, IconEdit, IconTrash } from '../components/Icons'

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
  const m = catMeta(product.category)

  return (
    <>
      <Link to="/products" className="back"><IconBack size={18} /> Products</Link>
      <div className="detail">
        <div className="card">
          {img ? <img src={img} className="hero" alt="" /> : <div className={`hero ph t${m.tint}`}>{m.emoji}</div>}
          <h1 className="dname">{product.name}</h1>
          <span className={`chipsm t${m.tint}`}>{m.emoji} {m.name}</span>
          <div className="bigprice">
            {money(latest?.price)}
            <small>per {latest?.quantity ?? product.quantity ?? '—'}</small>
          </div>
          {product.notes && <p className="notebox">{product.notes}</p>}
          <div className="two">
            <button className="btn" onClick={() => setEditing(true)}><IconEdit size={18} /> Edit</button>
            <button className="btn ghost danger" onClick={remove}><IconTrash size={18} /> Delete</button>
          </div>
        </div>

        <div className="card">
          <h2 className="cardtitle">Price trend</h2>
          <PriceChart points={history.map(h => ({ date: h.recorded_at, price: Number(h.price) }))} />
          {maxP && minP && (
            <div className="stats">
              <div className="stat hi"><span>Highest price</span><strong>{money(maxP.price)}</strong><em>{fmtDate(maxP.recorded_at)}</em></div>
              <div className="stat lo"><span>Lowest price</span><strong>{money(minP.price)}</strong><em>{fmtDate(minP.recorded_at)}</em></div>
            </div>
          )}
          <h3 className="cardsub">Price records</h3>
          <ul className="records">
            {[...history].reverse().map(h => (
              <li key={h.id}>
                <span className="grow">{fmtDate(h.recorded_at)}</span>
                <span className={'pill ' + (h.source === 'purchase' ? 'ok' : 'soft')}>{h.source === 'purchase' ? 'Purchase' : 'Manual'}</span>
                <strong>{money(h.price)}</strong>
                <span className="note">/ {h.quantity ?? '—'}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {editing && (
        <Sheet title="Edit product" onClose={() => setEditing(false)}>
          <ProductForm product={product} latest={latest} onCancel={() => setEditing(false)}
            onDone={() => { setEditing(false); load() }} />
        </Sheet>
      )}
    </>
  )
}
