import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import Login from './pages/Login'
import ShoppingList from './pages/ShoppingList'
import History from './pages/History'
import HistoryDetail from './pages/HistoryDetail'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  if (!ready) return <div className="center">Loading…</div>
  if (!session) return <Login />

  const me = session.user.email?.split('@')[0] ?? 'user'

  return (
    <BrowserRouter>
      <header className="topbar">
        <strong>🛒 Family Grocery</strong>
        <span className="muted">{me}</span>
        <button className="ghost" onClick={() => supabase.auth.signOut()}>Sign Out</button>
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
      <nav className="tabs">
        <NavLink to="/" end>Shopping List</NavLink>
        <NavLink to="/history">Shopping History</NavLink>
        <NavLink to="/products">Product Library</NavLink>
      </nav>
    </BrowserRouter>
  )
}
