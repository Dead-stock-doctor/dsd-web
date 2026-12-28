import { expect, test } from 'vitest'
import { decide } from './decide'
import { CUT, CUT_PRICE, FULL_PRICE_DAY, PLACES, SAVED_DAY, SCENES, captionOpacity, clock, frameAt } from './milkDay'

test('the two days add up', () => {
  expect(FULL_PRICE_DAY).toEqual({ binned: 22, wasted: 836, profit: -440 })
  expect(SAVED_DAY.profit).toBe(376)
  // The story says this cut needs no manager, so the real rules must agree.
  expect(decide(CUT, 8)).toMatchObject({ price: CUT_PRICE, tier: 'auto', isHeld: false })
})

test('each scene shows its own shelf, and the ends hold', () => {
  SCENES.forEach(({ hour, sold, binned }, i) => {
    expect(frameAt(i)).toMatchObject({ hour, scene: i, left: 40 - sold - binned })
  })
  expect(frameAt(-1)).toEqual(frameAt(0))
  expect(frameAt(99)).toEqual(frameAt(SCENES.length - 1))
})

test('the milk is thrown away only after closing', () => {
  for (let at = 2; at <= 3; at += 0.02) {
    const { hour, binned } = frameAt(at)
    if (binned > 0) expect(hour).toBe(22)
  }
})

test('only one caption shows at a time', () => {
  for (let at = 0; at < SCENES.length; at += 0.05)
    expect(SCENES.filter((_, i) => captionOpacity(i, at) > 0).length).toBeLessThanOrEqual(1)
})

test('every carton leaves once, and the clock reads like a clock', () => {
  expect(new Set(PLACES.map(({ turn }) => turn)).size).toBe(40)
  expect([8, 12, 14.26, 22].map(clock)).toEqual(['8:00 am', '12:00 pm', '2:15 pm', '10:00 pm'])
})
