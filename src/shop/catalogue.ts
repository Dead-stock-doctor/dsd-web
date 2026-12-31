import { isReduced } from '../format'
import type { Deal, OrderWindow, PackItem, ShopItem } from './api'
import type { Basket } from './basket'

export const LOW_STOCK = 5

export const CATEGORIES = [
  { id: 'produce', label: 'Fruit and vegetables', art: 'TOMATO', intro: 'Picked, packed and on the shelf within days.' },
  { id: 'dairy', label: 'Dairy and eggs', art: 'MILK', intro: 'Milk, curd, paneer, cheese and eggs.' },
  { id: 'bakery', label: 'Bakery', art: 'BREAD', intro: 'Bread, buns and cake.' },
  { id: 'meat', label: 'Meat and fish', art: 'FISH', intro: 'Kept cold and sold within two days.' },
  { id: 'pantry', label: 'Pantry', art: 'PASTA', intro: 'Things that keep: pasta, oats, cocoa and jam.' },
]

/** What is cheaper than usual and still there, the biggest saving first. */
export const bestDeals = (items: ShopItem[]) =>
  items
    .filter((item) => item.units > 0 && isReduced(item.list_price, item.price))
    .sort((a, b) => a.price / a.list_price - b.price / b.list_price)

/** Every word must be in the name or the category. */
export function search(items: ShopItem[], text: string): ShopItem[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  const labels = new Map(CATEGORIES.map(({ id, label }) => [id, label.toLowerCase()]))
  return items.filter((item) => {
    const about = `${item.name.toLowerCase()} ${labels.get(item.category) ?? ''}`
    return words.every((word) => about.includes(word))
  })
}

/** The basket against what the shop has now: never more than is left. */
export function summary(items: ShopItem[], basket: Basket) {
  const lines = items
    .map((item) => ({ item, count: Math.min(basket[item.sku] ?? 0, item.units) }))
    .filter(({ count }) => count > 0)
  const sum = (price: (item: ShopItem) => number) => lines.reduce((total, { item, count }) => total + count * price(item), 0)
  return { lines, total: sum((item) => item.price), saved: sum((item) => item.list_price - item.price) }
}

/** A business order: a price agreed with the negotiator counts only for exactly the packs it was agreed for. */
export function packSummary(items: PackItem[], basket: Basket, deals: Deal[]) {
  const lines = items
    .map((item) => {
      const count = Math.min(basket[item.sku] ?? 0, item.packs)
      const deal = deals.find(({ sku, status, packs }) => sku === item.sku && status === 'agreed' && packs === count)
      return { item, count, deal, price: deal?.asking ?? item.pack_price }
    })
    .filter(({ count }) => count > 0)
  return { lines, total: lines.reduce((sum, { count, price }) => sum + count * price, 0) }
}

/** Tonight's deals: the live list, plus the agent's offers it has not picked up yet (D70). */
/** One ordering window: its slot and when it closes. A demo window that is closed and reopened is a new one. */
export const windowKey = (window: Pick<OrderWindow, 'slot' | 'closes_at'>) => `${window.slot ?? 'closed'}:${window.closes_at ?? ''}`

export const withOffers = (deals: Deal[], offers: Deal[]) => [...deals, ...offers.filter(({ id }) => !deals.some((deal) => deal.id === id))]

/** The offer box after the store answers: never at or above what the store now asks. */
export const nextOffer = (price: number, asking: number) => Math.max(1, Math.min(price, Math.ceil(asking) - 1))

const clock = (time: string) =>
  new Date(time).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })
const dayOf = (time: Date) => time.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })

export const closing = (time: string) => clock(time)

/** "today at 10:00 pm", in the store's time zone. */
export const opening = (time: string, now = new Date()) =>
  `${dayOf(new Date(time)) === dayOf(now) ? 'today' : 'tomorrow'} at ${clock(time)}`

/** What became of an agent's offer, in words (D72). */
export const OUTCOME = {
  taken: { label: 'Taken', variant: 'green' },
  bargained: { label: 'Bargained, bought', variant: 'green' },
  no_deal: { label: 'Bargained, no deal', variant: 'yellow' },
  ignored: { label: 'Ignored', variant: 'red' },
  open: { label: 'Waiting', variant: 'neutral' },
} as const

/** Share of the offers whose fate is known that a business bought; null before any is known. */
export const takeRate = ({ taken, bargained, no_deal, ignored }: { taken: number; bargained: number; no_deal: number; ignored: number }) => {
  const known = taken + bargained + no_deal + ignored
  return known ? (taken + bargained) / known : null
}
