import { useState } from 'react'
import { supabase } from '../supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setErr('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setErr(`Login Failed: ${error.message}`)
    setBusy(false)
  }

  return (
    <div className="loginwrap">
      <div className="deco" aria-hidden="true">
        <span style={{ top: '8%', left: '10%', fontSize: 54, transform: 'rotate(-12deg)' }}>🥕</span>
        <span style={{ top: '16%', right: '12%', fontSize: 44, transform: 'rotate(10deg)' }}>🍓</span>
        <span style={{ top: '46%', left: '6%', fontSize: 40, transform: 'rotate(8deg)' }}>🥚</span>
        <span style={{ bottom: '14%', left: '14%', fontSize: 58, transform: 'rotate(-8deg)' }}>🍞</span>
        <span style={{ bottom: '10%', right: '10%', fontSize: 50, transform: 'rotate(14deg)' }}>🥑</span>
        <span style={{ top: '52%', right: '5%', fontSize: 36, transform: 'rotate(-10deg)' }}>🧀</span>
      </div>
      <form className="logincard" onSubmit={submit}>
        <div className="mascot">🛒</div>
        <h1>Family Grocery</h1>
        <p className="sub">Sign in to see what's on the list.</p>
        <label className="field"><span>Email</span>
          <input type="email" autoComplete="username" placeholder="you@family.com" value={email} onChange={e => setEmail(e.target.value)} required />
        </label>
        <label className="field"><span>Password</span>
          <input type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
        </label>
        {err && <p className="error">{err}</p>}
        <button className="btn full" disabled={busy}>{busy ? 'Logging in…' : 'Login'}</button>
      </form>
    </div>
  )
}
