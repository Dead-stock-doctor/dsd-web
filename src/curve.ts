import type { CurvePoint } from './api'
import { average, rupees } from './format'

/**
 * What learning added to a day's profit, or null when only one run has the day.
 *
 * The stock is paid for either way, so each rupee less missed is a rupee more profit on that stock.
 * This is not the store's total profit: the two runs do not receive exactly the same stock.
 */
export const extraProfit = ({ regret_on, regret_off }: CurvePoint): number | null =>
  regret_on === null || regret_off === null ? null : regret_off - regret_on

/** Compared only over days that have both values, so every figure describes the same days. */
export function compare(points: CurvePoint[]) {
  const both = points.filter((point) => extraProfit(point) !== null)
  const on = average(both.map((point) => point.regret_on ?? 0))
  const off = average(both.map((point) => point.regret_off ?? 0))
  return {
    days: both.length,
    on,
    off,
    change: on !== null && off ? (on - off) / off : null,
    profit: both.length ? both.reduce((sum, point) => sum + (extraProfit(point) ?? 0), 0) : null,
  }
}

/** "+₹120" for a gain, "-₹120" for a loss. */
export const signedRupees = (value: number) => (value > 0 ? `+${rupees(value)}` : rupees(value))
