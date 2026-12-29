import { describe, expect, it } from 'vitest'
import { compare, extraProfit, signedRupees } from './curve'

const point = (sim_day: number, regret_on: number | null, regret_off: number | null) => ({ sim_day, regret_on, regret_off })

describe('extra profit with learning', () => {
  it('is the money no longer missed, and negative on a day learning did worse', () => {
    expect(extraProfit(point(1, 100, 250))).toBe(150)
    expect(extraProfit(point(2, 300, 180))).toBe(-120)
  })

  it('adds up only the days both runs have', () => {
    const result = compare([point(1, 100, 250), point(2, 300, 180), point(3, 50, null), point(4, null, 900)])
    expect(result).toMatchObject({ days: 2, profit: 30, on: 200, off: 215 })
  })

  it('is unknown until both runs share a day', () => {
    expect(extraProfit(point(1, 100, null))).toBeNull()
    expect(compare([point(1, 100, null)])).toMatchObject({ days: 0, profit: null, change: null })
  })

  it('shows its sign', () => {
    expect(signedRupees(773.75)).toBe('+₹773.75')
    expect(signedRupees(-120)).toBe('-₹120')
    expect(signedRupees(0)).toBe('₹0')
  })
})
