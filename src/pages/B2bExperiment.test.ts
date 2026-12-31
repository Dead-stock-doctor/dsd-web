import { expect, test } from 'vitest'
import { b2bResult, comparison } from './b2bResult'

// The page shows a copy of the recorded run; numbers must never be typed in by hand (D73). The recorded run is
// results/b2b_10.json in dsd-platform. With dsd-platform cloned next to this repo (`make clone-all`, as in
// `make test-all`) the copy is checked against it here; on its own, dsd-web skips that check and dsd-platform's CI
// makes it (tests/test_web_copy.py).
const files = import.meta.glob<RecordedRun>('../../../dsd-platform/results/b2b_10.json', { eager: true, import: 'default' })
const recorded = Object.values(files)[0] as RecordedRun

type Totals = typeof b2bResult.with
type RecordedRun = {
  seed: number
  days: number
  without: { totals: Totals; daily: { sim_day: number; units_wasted: number }[] }
  with: {
    totals: Totals
    daily: { sim_day: number; units_wasted: number }[]
    nights: Record<string, { offers: number; taken: number; bargained: number; ordered_value: number }>
    agent_deals: { summary: typeof b2bResult.offers }
  }
}

test('the copy names the recorded run it came from', () => {
  expect(b2bResult.source).toBe('results/b2b_10.json')
})

test.skipIf(!recorded)('the page shows the recorded B2B run exactly', () => {
  expect(b2bResult.seed).toBe(recorded.seed)
  expect(b2bResult.days).toBe(recorded.days)
  expect(b2bResult.without).toEqual(recorded.without.totals)
  expect(b2bResult.with).toEqual(recorded.with.totals)
  expect(b2bResult.offers).toEqual(recorded.with.agent_deals.summary)
  for (const day of b2bResult.daily) {
    const without = recorded.without.daily.find((d) => d.sim_day === day.sim_day)
    const with_ = recorded.with.daily.find((d) => d.sim_day === day.sim_day)
    const night = recorded.with.nights[String(day.sim_day)]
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
