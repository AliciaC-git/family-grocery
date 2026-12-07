import { useEffect, useRef } from 'react'
import { supabase } from './supabase'

export const today = () => new Date().toISOString().slice(0, 10)

export const money = (n: number | null | undefined) =>
  n == null ? '—' : 'RM ' + Number(n).toFixed(2)

export const fmtDate = (d: string) =>
  new Date(d.slice(0, 10) + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short', day: '2-digit', year: 'numeric',
  })

export const imageUrl = (path: string | null) =>
  path ? supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl : null

/** Re-run `cb` whenever the table changes (Supabase Realtime). */
export function useRealtime(table: string, cb: () => void) {
  const ref = useRef(cb)
  ref.current = cb
  useEffect(() => {
    const ch = supabase
      .channel(`rt-${table}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => ref.current())
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [table])
}

/** Find a product by name (case-insensitive) or create it. */
export async function ensureProduct(name: string, category: string | null) {
  const clean = name.trim()
  const { data } = await supabase.from('products').select('id').ilike('name', clean).limit(1)
  if (data && data.length) return data[0].id as string
  const { data: p, error } = await supabase
    .from('products').insert({ name: clean, category }).select('id').single()
  if (error) throw error
  return p.id as string
}
