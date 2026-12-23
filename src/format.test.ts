import { expect, test } from 'vitest'
import { agentName, confidence, cut, rupees } from './format'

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
