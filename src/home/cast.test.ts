import { expect, test } from 'vitest'
import { CAST, whereIs } from './cast'

test('shoppers come in from out of sight and leave again', () => {
  for (const shopper of CAST) {
    const moments = shopper.path.map(([at]) => at)
    expect(moments).toEqual([...moments].sort((a, b) => a - b))
    for (const [, x] of [shopper.path[0], shopper.path.at(-1)!]) expect(x < -60 || x > 700).toBe(true)
    expect(whereIs(shopper, moments[0] - 0.1)).toBeNull()
    expect(whereIs(shopper, moments.at(-1)! + 0.1)).toBeNull()
  }
})

test('nobody buys at full price in the evening, and nobody is there at closing', () => {
  const at = (moment: number) => CAST.filter((shopper) => whereIs(shopper, moment))
  expect(at(2)).toHaveLength(2)
  expect(at(2).every(({ buysAt }) => buysAt === undefined)).toBe(true)
  expect(at(3)).toHaveLength(0)
  expect(at(6).every(({ buysAt }) => buysAt! < 6)).toBe(true)
})
