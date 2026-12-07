import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { imageUrl, money, useRealtime } from '../lib'
import { PricePoint, Product, catMeta } from '../types'
import Filters from '../components/Filters'
import ProductForm from '../components/ProductForm'
import Sheet from '../components/Sheet'
import { IconPlus } from '../components/Icons'

export default function Products() {
  const nav = useNavigate()
  const [products, setProducts] = useState<Product[]>([])
  const [loaded, setLoaded] = useState(false)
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
    setProducts((p as Product[]) ?? []); setLatest(map); setLoaded(true)
  }
  useEffect(() => { load() }, [])
  useRealtime('products', load)
  useRealtime('price_history', load)

  const shown = products.filter(p =>
    (!cat || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Product library</h1>
          <p className="sub">{products.length} {products.length === 1 ? 'product' : 'products'} with latest prices</p>
        </div>
        <button className="btn" onClick={() => setAdding(true)}><IconPlus size={18} /> <span className="hide-sm">Add product</span><span className="show-sm">Add</span></button>
      </div>

      <Filters cat={cat} setCat={setCat} q={q} setQ={setQ} />

      {loaded && shown.length === 0 && (
        <div className="empty"><div>📦</div><strong>No products found</strong><p>Add one, or fill in a price from Shopping History.</p></div>
      )}
      <div className="pgrid">
        {shown.map(p => {
          const l = latest[p.id]
          const img = imageUrl(p.image_path)
          const m = catMeta(p.category)
          return (
            <Link key={p.id} to={`/products/${p.id}`} className="pcard">
              {img ? <img className="pimg" src={img} alt="" loading="lazy" /> : <div className={`pimg t${m.tint}`}>{m.emoji}</div>}
              <strong className="pname">{p.name}</strong>
              <span className={`chipsm t${m.tint}`}>{m.emoji} {m.name}</span>
              <span className="price">{money(l?.price)}</span>
              <span className="note">{l?.quantity || p.quantity ? `per ${l?.quantity ?? p.quantity}` : ''}</span>
            </Link>
          )
        })}
      </div>

      {adding && (
        <Sheet title="Add product" onClose={() => setAdding(false)}>
          <ProductForm onDone={id => nav(`/products/${id}`)} onCancel={() => setAdding(false)} />
        </Sheet>
      )}
    </>
  )
}
