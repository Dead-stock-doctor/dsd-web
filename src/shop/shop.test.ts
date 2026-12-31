import { expect, test } from 'vitest'
import type { Batch } from '../api'
import { onSale } from '../day'
import { stockRows } from '../pages/stockRows'
import type { Deal, PackItem, ShopItem } from './api'
import { readBasket, setCount } from './basket'
import { bestDeals, nextOffer, opening, OUTCOME, packSummary, search, summary, takeRate, windowKey, withOffers } from './catalogue'

const item = (change: Partial<ShopItem>): ShopItem => ({
  sku: 'MILK-1L', name: 'Toned milk 1 L', category: 'dairy', price: 60, list_price: 60, units: 10,
  is_last_day: false, is_top_pick: false, ...change,
})
const bread = item({ sku: 'BREAD', name: 'White bread', category: 'bakery', price: 27, list_price: 45 })
const jam = item({ sku: 'JAM', name: 'Jam', category: 'pantry', price: 99, list_price: 110 })

test('a basket never asks for more than is left', () => {
  const { lines, total, saved } = summary([item({ units: 2 }), bread], { 'MILK-1L': 5, BREAD: 1, GONE: 3 })
  expect(lines.map(({ count }) => count)).toEqual([2, 1])
  expect([total, saved]).toEqual([147, 18])
})

test('counts are set, removed, and read back safely', () => {
  expect(setCount({ A: 1 }, 'B', 2)).toEqual({ A: 1, B: 2 })
  expect(setCount({ A: 1 }, 'A', 0)).toEqual({})
  expect(readBasket('{"A":2,"B":-1,"C":1.5,"D":"x"}')).toEqual({ A: 2 })
  for (const broken of [null, 'nonsense', 'null', '[]']) expect(readBasket(broken)).toEqual({})
})

test('deals are cheaper than usual, in stock, and the best is first', () => {
  const deals = bestDeals([item({}), jam, bread, item({ sku: 'OLD', price: 1, units: 0 })])
  expect(deals.map(({ sku }) => sku)).toEqual(['BREAD', 'JAM'])
})

test('search looks at names and categories', () => {
  const all = [item({}), bread, jam]
  expect(search(all, 'MILK toned')).toHaveLength(1)
  expect(search(all, 'bakery')).toEqual([bread])
  expect(search(all, 'pizza')).toEqual([])
  expect(search(all, ' ')).toHaveLength(3)
})

const pack: PackItem = { sku: 'MILK-1L', name: 'Milk', category: 'dairy', pack_size: 12, pack_price: 663, unit_price: 60, packs: 4 }
const deal: Deal = {
  id: 'd', sku: 'MILK-1L', name: 'Milk', pack_size: 12, packs: 2, pack_price: 663, asking: 580, status: 'agreed', offers_left: 2, messages: [],
}

test('an agreed price counts only for the packs it was agreed for', () => {
  expect(packSummary([pack], { 'MILK-1L': 2 }, [deal])).toMatchObject({ total: 1160, lines: [{ deal: { id: 'd' } }] })
  expect(packSummary([pack], { 'MILK-1L': 3 }, [deal]).total).toBe(1989)
  expect(packSummary([pack], { 'MILK-1L': 2 }, [{ ...deal, status: 'open' }]).total).toBe(1326)
  expect(packSummary([pack], { 'MILK-1L': 9 }, []).lines[0].count).toBe(4)
})

test('the next window is named by the day in the store’s time zone', () => {
  const now = new Date('2026-12-29T17:45:00Z') // 23:15 in India
  expect(opening('2026-12-29T23:30:00Z', now)).toMatch(/^tomorrow at 5:00/)
  expect(opening('2026-12-29T16:30:00Z', new Date('2026-12-29T06:00:00Z'))).toMatch(/^today at 10:00/)
})

const batch = (change: Partial<Batch>): Batch => ({
  batch_id: 'B-1', sku: 'MILK-1L', name: 'Milk', category: 'dairy', units: 5, list_price: 60, price: 60, hours_to_expiry: 9, status: 'active', ...change,
})

test('inventory adds up what is on sale and puts what is out last', () => {
  const rows = stockRows([
    batch({ status: 'expired', units: 7 }), batch({ batch_id: 'B-2', price: 48 }), batch({ batch_id: 'B-3', units: 20, hours_to_expiry: 33 }),
    batch({ batch_id: 'B-4', sku: 'A', name: 'Apple', units: 0, status: 'sold_out', price: 10, list_price: 40 }),
  ])
  expect(rows.map(({ sku, units, price, original, hoursLeft }) => [sku, units, price, original, hoursLeft])).toEqual([
    ['MILK-1L', 25, 48, 60, 9], ['A', 0, 40, 40, null],
  ])
})

test('restocked food is on the shelf before it has a label', () => {
  expect(onSale([], [batch({ price: 55 })])).toMatchObject([{ price: 55 }])
})

test('the offer box never stays at or above what the store asks', () => {
  expect(nextOffer(331, 325)).toBe(324)  // the store came down below the old offer
  expect(nextOffer(250, 325)).toBe(250)  // a lower offer is kept
  expect(nextOffer(5, 1)).toBe(1)
})

test("tonight's deals take the live copy of an offer, so a taken offer is no longer an offer", () => {
  const offer = { id: 'd1', sku: 'MILK-1L', status: 'open', origin: 'agent' } as Deal
  const taken = { ...offer, status: 'agreed' } as Deal
  const other = { id: 'd2', sku: 'BREAD', status: 'open', origin: 'agent' } as Deal
  expect(withOffers([taken], [offer, other])).toEqual([taken, other])
})

test('the Businesses page counts the share of known offers bought, and names every outcome (D72)', () => {
  expect(takeRate({ taken: 1, bargained: 1, no_deal: 1, ignored: 1 })).toBe(0.5)
  expect(takeRate({ taken: 0, bargained: 0, no_deal: 0, ignored: 0 })).toBeNull()
  expect(Object.keys(OUTCOME).sort()).toEqual(['bargained', 'ignored', 'no_deal', 'open', 'taken'])
})

test('a reopened demo window is a new window, so its offers are asked for again', () => {
  const first = windowKey({ slot: 'night', closes_at: '2026-12-31T23:00:00+05:30' })
  const reopened = windowKey({ slot: 'night', closes_at: '2026-12-31T23:10:00+05:30' })
  const morning = windowKey({ slot: 'morning', closes_at: '2026-12-31T23:00:00+05:30' })
  expect(first).not.toBe(reopened)
  expect(first).not.toBe(morning)
  expect(windowKey({ slot: 'night', closes_at: '2026-12-31T23:00:00+05:30' })).toBe(first)
})
