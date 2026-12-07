export const CATEGORIES = ['Vegetables', 'Meat', 'Seafood', 'Eggs & Dairy', 'Grains', 'Condiments', 'Beverages', 'Snacks', 'Household', 'Other']

export type ShoppingItem = {
  id: string; name: string; quantity: string | null; category: string | null
  notes: string | null; added_by: string | null; checked: boolean; created_at: string
}
export type Trip = { id: string; trip_date: string; created_at: string }
export type TripItem = {
  id: string; trip_id: string; name: string; category: string | null
  quantity: string | null; price: number | null; notes: string | null; added_by: string | null
}
export type Product = {
  id: string; name: string; category: string | null; quantity: string | null
  notes: string | null; image_path: string | null; created_at: string
}
export type PricePoint = {
  id: string; product_id: string; price: number; quantity: string | null
  recorded_at: string; source: string; created_at: string
}

const EMOJI: Record<string, string> = {
  Vegetables: '🥬', Meat: '🥩', Seafood: '🦐', 'Eggs & Dairy': '🥚', Grains: '🍚',
  Condiments: '🧂', Beverages: '🧋', Snacks: '🍪', Household: '🧻', Other: '🛍️',
}

/** Emoji + colour tint (0-4) for a category. Unknown categories fall back to "Other". */
export function catMeta(c?: string | null) {
  const name = c || 'Other'
  const i = Math.max(0, CATEGORIES.indexOf(name))
  return { name, emoji: EMOJI[name] ?? '🛍️', tint: i % 5 }
}
export const catOrder = (name: string) => {
  const i = CATEGORIES.indexOf(name)
  return i < 0 ? 99 : i
}
