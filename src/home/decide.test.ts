import { expect, test } from 'vitest'
import { decide } from './decide'

test('small cuts are automatic and deeper ones go to a manager', () => {
  expect(decide(0, 10)).toMatchObject({ price: 60, tier: 'keep' })
  expect(decide(0.3, 10)).toMatchObject({ price: 42, tier: 'auto', isHeld: false })
  expect(decide(0.35, 10)).toMatchObject({ price: 39, tier: 'manager', isHeld: false })
})

test('below cost only near expiry, and never past the maximum cut', () => {
  expect(decide(0.5, 10)).toMatchObject({ price: 39, isHeld: true })
  expect(decide(0.5, 4)).toMatchObject({ price: 30, isHeld: false, tier: 'manager' })
  expect(decide(0.6, 4)).toMatchObject({ price: 30, isHeld: true })
})
