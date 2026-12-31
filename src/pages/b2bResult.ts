import { wholeRupees } from '../format'
import result from './b2bExperiment.json'

/** The recorded B2B experiment (D73), copied from results/b2b_10.json; a test keeps the two the same. */
export const b2bResult = result

type Totals = typeof result.with
export type B2bDay = (typeof result.daily)[number]

const signed = (value: number, show: (value: number) => string) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${show(Math.abs(value))}`

/** Rows of the comparison: what each total was without and with the businesses, and the change. */
export function comparison(without: Totals, with_: Totals) {
  const row = (label: string, key: keyof Totals, show: (value: number) => string) => ({
    label, without: show(without[key]), with: show(with_[key]), change: signed(with_[key] - without[key], show),
  })
  const units = (value: number) => `${value} units`
  return [
    row('Units wasted', 'units_wasted', units),
    row('Waste value (at cost)', 'waste_value', wholeRupees),
    row('Revenue', 'revenue', wholeRupees),
    row('Gross margin', 'gross_margin', wholeRupees),
    row('Margin minus waste', 'margin_after_waste', wholeRupees),
    row('Given away in discounts', 'markdown_spend', wholeRupees),
  ]
}
