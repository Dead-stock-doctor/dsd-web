import { expect, test } from 'vitest'
import type { Proposal } from './api'
import { lastDay, productDays } from './day'
import { evidenceText, extraAdvice, pastResult, plainReason } from './reason'

const row = (change: Partial<Proposal>): Proposal => ({
  proposal_id: 'p', run_id: 'r', batch_id: 'B-MILK-1', sku: 'MILK-1L', current_price: 60, list_price: 60, price: 60,
  floor_price: 30, agent: 'shelf_price', action: 'markdown', items: [], bundle_price: null, rationale: '',
  lesson_ids: [], status: 'auto', sim_day: 2, sim_hour: 9, created_at: '', ...change,
})
const kinds = (rows: Proposal[]) => productDays(rows, 2).map(({ marks }) => marks.map(({ kind }) => kind))

test('a decision is a cut only when it lowers the price', () => {
  const rows = [row({ sim_hour: 15, price: 54 }), row({ sim_hour: 9 }), row({ sim_hour: 17, price: 54 })]
  expect(kinds(rows)).toEqual([['kept', 'cut', 'kept']])
  expect(lastDay(rows)).toBe(2)
  expect(lastDay([])).toBe(0)
})

test('a day starts from the price an earlier day left', () => {
  expect(kinds([row({ sim_day: 1, price: 48 }), row({ price: 48 })])).toEqual([['kept']])
  expect(productDays([row({ sim_day: 1 })], 2)).toEqual([])
})

test('kits always show, offers never do, and a manager gets the credit', () => {
  const [line] = productDays([row({ action: 'bundle', status: 'approved' }), row({ action: 'offer', price: 40 })], 2)
  expect(line.marks.map(({ kind, by }) => [kind, by])).toEqual([['kit', 'manager']])
  expect(line.price).toBe(60)
  expect(line.marks[0].isLower).toBe(false)
})

test('the deepest cut comes first', () => {
  const rows = [row({ price: 54 }), row({ batch_id: 'B-BREAD-1', price: 30 })]
  expect(productDays(rows, 2).map(({ batchId }) => batchId)).toEqual(['B-BREAD-1', 'B-MILK-1'])
})

const why = (change: Partial<Proposal>) => plainReason(row(change), (sku) => sku.toLowerCase())
const cut = (percent: number, price: string, mean: string) =>
  `Mark down ${percent}% to Rs ${price}: dairy with 0-6h to expiry, posterior mean ${mean} (sampled 0.91).`

test('the shelf-price agent is put into shop words', () => {
  expect(why({ price: 42, rationale: cut(30, '42.00', '0.80') }).text).toBe(
    '30% off looks best for dairy with 0 to 6 hours left. The agent is about 80% sure.',
  )
  expect(why({ price: 54, rationale: cut(10, '54.00', '0.50') }).text).toBe(
    'Trying 10% off for dairy with 0 to 6 hours left. The agent is still learning what works here.',
  )
  expect(why({ price: 54, rationale: cut(0, '60.00', '0.50') }).text).toBe('Stays at ₹54: a price is never raised again.')
  expect(why({ rationale: 'Mark down 0% to Rs 60.00: meat with 24+h to expiry, posterior mean 0.67 (sampled 0.90).' }).text)
    .toBe('Full price looks best for meat and fish with more than 24 hours left. The agent is about 67% sure.')
})

test('a kit is named, and anything unknown stays as written', () => {
  const kit = { action: 'bundle', items: ['MILK-1L', 'JAM', 'OATS'], bundle_price: 180 }
  expect(why({ ...kit, rationale: 'Breakfast Kit: Includes milk.' })).toEqual({
    title: 'Breakfast Kit', text: 'Sold together with jam and oats for ₹180.',
  })
  expect(why({ ...kit, rationale: 'Fallback kit from category pairings (model unavailable).' }).title).toBe('Ready-made kit')
  expect(why({ rationale: 'Something new' }).text).toBe('Something new')
})

test('lesson evidence is read as numbers, or left alone', () => {
  const line = 'day 2 batch B-SALAD-002: 15% off earned Rs 306; 50% would have earned Rs 990.50 (regret Rs 684.50).'
  expect(pastResult(line)).toEqual({ day: 2, tried: 0.15, earned: 306, best: 0.5, couldEarn: 990.5 })
  expect(pastResult(line.replace('15% off', 'no markdown'))?.tried).toBe(0)
  expect(pastResult('A manager wrote this')).toBeNull()
})

test('evidence with only the money missed becomes a sentence', () => {
  expect(evidenceText('Batch B-SALAD-004 showed a regret of 522.0 with the best discount being 0.4.')).toBe(
    '40% off would have earned ₹522 more on one past batch.',
  )
  expect(evidenceText('a manager wrote this')).toBe('A manager wrote this')
})

test('advice shows only when it says more than the card', () => {
  const advice = 'When a dairy batch has 6-12h to expiry and rain is present, mark it down 40%.'
  expect(extraAdvice({ advice, suggested_discount: 0.4 })).toBeNull()
  expect(extraAdvice({ advice, suggested_discount: 0.5 })).toBe(advice)
  expect(extraAdvice({ advice: 'When it rains, bundle the salad.', suggested_discount: 0.4 })).not.toBeNull()
})
