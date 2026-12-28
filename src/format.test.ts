import { expect, test } from 'vitest'
import { agentName, average, confidence, cut, heldNote, offerStatus, offerText, rupees, situation, timeLeft } from './format'

test('rupees shows paise only when there are some', () => {
  expect(rupees(48)).toBe('₹48')
  expect(rupees(47.5)).toBe('₹47.50')
  expect(rupees(125000)).toBe('₹1,25,000')
})

test('cut describes the discount', () => {
  expect(cut(60, 48)).toBe('20% off')
  expect(cut(60, 60)).toBe('no change')
  expect(cut(0, 10)).toBe('no change')
})

test('names and confidence', () => {
  expect(agentName('shelf_price')).toBe('Shelf price')
  expect(agentName(null)).toBe('Unknown')
  expect(confidence(6, 2)).toBe(0.75)
})

test('a kept price is explained only when the agent asked for a higher one', () => {
  const reason = 'Mark down 10% to Rs 54.00: dairy with 0-6h to expiry.'
  expect(heldNote(reason, 48)).toBe('Stays at ₹48: a price is never raised again.')
  expect(heldNote(reason, 54)).toBeNull()
  expect(heldNote('Fallback kit from category pairings.', 48)).toBeNull()
})

test('situations read as words', () => {
  expect(situation('dairy | 6-12h to expiry | rain | event=none | payday=no')).toBe(
    'Dairy, 6 to 12 hours left, rainy day',
  )
  expect(situation('meat | 48h+ to expiry | fog | event=festival | payday=yes')).toBe(
    'Meat and fish, 48h+ to expiry, fog, festival, payday',
  )
})

test('time left and averages', () => {
  expect([timeLeft(-2), timeLeft(5), timeLeft(72)]).toEqual(['expired', '5 h left', '3 days left'])
  expect(average([])).toBeNull()
  expect(average([10, 20])).toBe(15)
})

test('an offer names its members or its café, without ids', () => {
  expect(offerText('[young_families] Fresh milk for tonight')).toEqual({
    audience: 'young families',
    text: 'Fresh milk for tonight',
  })
  expect(offerText('Brewhouse Café (cafe_brewhouse), 30 units @ Rs 40.0: Hello').text).toBe(
    'Brewhouse Café, 30 units @ Rs 40.0: Hello',
  )
})

test('an open offer ends with its day', () => {
  expect(offerStatus({ status: 'open', sim_day: 4 }, 4).label).toBe('Open')
  expect(offerStatus({ status: 'open', sim_day: 3 }, 4).label).toBe('Ended')
  expect(offerStatus({ status: 'declined', sim_day: 3 }, 4).label).toBe('Declined')
})
