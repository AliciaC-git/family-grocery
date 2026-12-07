import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import Login from './pages/Login'
import ShoppingList from './pages/ShoppingList'
import History from './pages/History'
import HistoryDetail from './pages/HistoryDetail'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import { IconBox, IconList, IconLogout, IconReceipt } from './components/Icons'

const NAV = [
  { to: '/', end: true, full: 'Shopping List', short: 'List', Icon: IconList },
  { to: '/history', end: false, full: 'Shopping History', short: 'History', Icon: IconReceipt },
  { to: '/products', end: false, full: 'Product Library', short: 'Products', Icon: IconBox },
]

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

function Logo() {
  return <div className="logo"><i>🛒</i><span>Family Grocery</span></div>
}

function Avatar({ name }: { name: string }) {
  const tint = name.charCodeAt(0) % 5
  return <span className={`avatar t${tint}`}>{name.charAt(0).toUpperCase()}</span>
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  if (!ready) return <div className="splash">🛒<span>Loading…</span></div>
  if (!session) return <Login />

  const me = session.user.email?.split('@')[0] ?? 'user'
  const signOut = () => supabase.auth.signOut()

  return (
    <BrowserRouter>
      <ScrollTop />
      <div className="shell">
        <aside className="side">
          <Logo />
          <nav>
            {NAV.map(n => (
              <NavLink key={n.to} to={n.to} end={n.end}><n.Icon />{n.full}</NavLink>
            ))}
          </nav>
          <div className="me">
            <Avatar name={me} />
            <span className="grow">{me}</span>
            <button className="icon" onClick={signOut} aria-label="Sign out" title="Sign out"><IconLogout size={20} /></button>
          </div>
        </aside>

        <div className="mainwrap">
          <header className="mtop">
            <Logo />
            <span className="grow" />
            <Avatar name={me} />
            <button className="icon" onClick={signOut} aria-label="Sign out"><IconLogout size={20} /></button>
          </header>
          <main>
            <Routes>
              <Route path="/" element={<ShoppingList me={me} />} />
              <Route path="/history" element={<History />} />
              <Route path="/history/:id" element={<HistoryDetail />} />
              <Route path="/products" element={<Products />} />
              <Route path="/products/:id" element={<ProductDetail />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </main>
        </div>

        <nav className="bottom">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.end}><n.Icon />{n.short}</NavLink>
          ))}
        </nav>
      </div>
    </BrowserRouter>
  )
}
