import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { fmtDate, money } from '../lib'

type Row = { id: string; trip_date: string; trip_items: { price: number | null }[] }

export default function History() {
  const [trips, setTrips] = useState<Row[]>([])

  useEffect(() => {
    supabase.from('trips').select('id, trip_date, trip_items(price)')
      .order('trip_date', { ascending: false })
      .then(({ data }) => setTrips((data as Row[]) ?? []))
  }, [])

  return (
    <>
      <h2>购物记录</h2>
      {trips.length === 0 && <p className="muted center">还没有购物记录</p>}
      <ul className="list">
        {trips.map(t => {
          const total = t.trip_items.reduce((s, i) => s + (i.price ?? 0), 0)
          const missing = t.trip_items.filter(i => i.price == null).length
          return (
            <li key={t.id}>
              <Link to={`/history/${t.id}`} className="grow linkrow">
                <strong>{fmtDate(t.trip_date)}</strong>
                <div className="muted">
                  {t.trip_items.length} 件 · 合计 {money(total)}
                  {missing > 0 && <span className="warn"> · {missing} 件未填价格</span>}
                </div>
              </Link>
              <span>›</span>
            </li>
          )
        })}
      </ul>
    </>
  )
}
