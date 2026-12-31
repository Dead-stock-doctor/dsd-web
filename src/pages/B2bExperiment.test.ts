import { expect, test } from 'vitest'
import recorded from '../../../results/b2b_10.json'
import { b2bResult, comparison } from './b2bResult'

// The page shows a copy of the recorded run; numbers must never be typed in by hand (D73).

test('the page shows the recorded B2B run exactly', () => {
  expect(b2bResult.seed).toBe(recorded.seed)
  expect(b2bResult.days).toBe(recorded.days)
  expect(b2bResult.without).toEqual(recorded.without.totals)
  expect(b2bResult.with).toEqual(recorded.with.totals)
  expect(b2bResult.offers).toEqual(recorded.with.agent_deals.summary)
  for (const day of b2bResult.daily) {
    const without = recorded.without.daily.find((d: { sim_day: number }) => d.sim_day === day.sim_day)
    const with_ = recorded.with.daily.find((d: { sim_day: number }) => d.sim_day === day.sim_day)
    const night = recorded.with.nights[String(day.sim_day) as keyof typeof recorded.with.nights]
    expect([day.wasted_without, day.wasted_with]).toEqual([without!.units_wasted, with_!.units_wasted])
    expect([day.offers, day.bought, day.ordered]).toEqual([night.offers, night.taken + night.bargained, night.ordered_value])
  }
})

test('the comparison shows each change with its sign', () => {
  const rows = comparison(b2bResult.without, b2bResult.with)
  const wasted = rows.find(({ label }) => label === 'Units wasted')!
  expect(wasted.change).toBe(`−${b2bResult.without.units_wasted - b2bResult.with.units_wasted} units`)
  expect(rows.find(({ label }) => label === 'Margin minus waste')!.change.startsWith('+')).toBe(true)
})
