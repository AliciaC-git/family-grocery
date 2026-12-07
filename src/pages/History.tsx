import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { fmtDate, money } from '../lib'
import { IconChevron } from '../components/Icons'

type Row = { id: string; trip_date: string; trip_items: { price: number | null }[] }

export default function History() {
  const [trips, setTrips] = useState<Row[] | null>(null)

  useEffect(() => {
    supabase.from('trips').select('id, trip_date, trip_items(price)')
      .order('trip_date', { ascending: false })
      .then(({ data }) => setTrips((data as Row[]) ?? []))
  }, [])

  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Shopping history</h1>
          <p className="sub">Every grocery run, newest first</p>
        </div>
      </div>
      {trips && trips.length === 0 && (
        <div className="empty"><div>🧾</div><strong>No shopping records yet</strong><p>Tick items off your list, then move them here.</p></div>
      )}
      <ul className="items">
        {(trips ?? []).map((t, idx) => {
          const total = t.trip_items.reduce((s, i) => s + (i.price ?? 0), 0)
          const missing = t.trip_items.filter(i => i.price == null).length
          const d = new Date(t.trip_date + 'T00:00:00')
          return (
            <li key={t.id}>
              <Link to={`/history/${t.id}`} className="trip">
                <div className={`datetile t${idx % 5}`}>
                  <span>{d.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                  <b>{d.getDate()}</b>
                </div>
                <div className="grow">
                  <strong className="tripdate">{fmtDate(t.trip_date)}</strong>
                  <div className="note">{t.trip_items.length} {t.trip_items.length === 1 ? 'item' : 'items'}, total {money(total)}</div>
                  {missing > 0 && <span className="pill warn">{missing} without price</span>}
                </div>
                <IconChevron size={20} />
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
