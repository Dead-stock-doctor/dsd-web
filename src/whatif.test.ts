import { expect, test } from 'vitest'
import { describe as words, fromParsed, isComplete, toRequest, totals } from './whatif'

const COSTS = new Map([['B-MILK-003', 40], ['B-BREAD-003', 20]])

test('margin is revenue minus the cost of units sold and wasted (hand-checked)', () => {
  const t = totals([
    { batch_id: 'B-MILK-003', revenue: 1500, units_sold: 30, units_wasted: 5 }, // 1500 - 35 x 40 = 100
    { batch_id: 'B-BREAD-003', revenue: 450.5, units_sold: 15, units_wasted: 2 }, // 450.5 - 17 x 20 = 110.5
  ], COSTS)
  expect(t).toEqual({ units_sold: 45, revenue: 1950.5, units_wasted: 7, waste_value: 240, margin: 210.5 })
})

test('an unknown unit cost leaves margin and waste value out rather than guessing', () => {
  const t = totals([{ batch_id: 'B-FISH-003', revenue: 100, units_sold: 2, units_wasted: 1 }], COSTS)
  expect(t.margin).toBeNull()
  expect(t.waste_value).toBeNull()
  expect(t.revenue).toBe(100)
})

test('a bundle is a shelf price cut; an offer goes to the offer channel', () => {
  const form = { day: 3, target: 'batch' as const, batch: 'B-MILK-003', category: '', hour: 14, action: 'bundle' as const, percent: 25 }
  expect(toRequest(form)).toEqual({ sim_day: 3, actions: [{ batch_id: 'B-MILK-003', discount: 0.25, from_hour: 14, channel: 'shelf' }] })
  expect(toRequest({ ...form, action: 'offer', target: 'category', category: 'dairy' }).actions[0])
    .toEqual({ category: 'dairy', discount: 0.25, from_hour: 14, channel: 'offer' })
  expect(isComplete(form)).toBe(true)
  expect(isComplete({ ...form, hour: 22 })).toBe(false)
  expect(isComplete({ ...form, percent: 95 })).toBe(false)
})

test('a parsed question becomes a form and reads back in words', () => {
  const parsed = { sim_day: 7, batch_id: null, category: 'bakery', hour: 18, action: 'offer' as const, discount: 0.2 }
  expect(fromParsed(parsed)).toMatchObject({ day: 7, target: 'category', category: 'bakery', hour: 18, percent: 20 })
  expect(words(parsed)).toEqual([['Day', '7'], ['Category', 'bakery'], ['From', '18:00'], ['Action', 'Loyalty offer'], ['Discount', '20%']])
})
