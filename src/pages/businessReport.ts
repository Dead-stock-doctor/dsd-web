import type { ApprovalRow, CurvePoint, DailyReport } from '../api'

/** Totals over the chosen days for one learning mode (D66). Margin share is margin over revenue. Margin after waste
 * also takes off what the wasted units cost, so it is revenue minus the cost of every unit that finished (D68). */
export function totals(rows: DailyReport[]) {
  const sum = (pick: (row: DailyReport) => number) => rows.reduce((total, row) => total + pick(row), 0)
  const revenue = sum((row) => row.revenue)
  const margin = sum((row) => row.gross_margin)
  const wasteValue = sum((row) => row.waste_value)
  const replayed = rows.every((row) => row.recovered_vs_baseline !== null)
  return {
    revenue,
    margin,
    marginAfterWaste: margin - wasteValue,
    marginShare: revenue > 0 ? margin / revenue : null,
    markdown: sum((row) => row.markdown_spend),
    sold: sum((row) => row.units_sold),
    wasted: sum((row) => row.units_wasted),
    wasteValue,
    recovered: replayed && rows.length > 0 ? sum((row) => row.recovered_vs_baseline ?? 0) : null,
  }
}

/** Per-day points for the shared chart: one value with learning on, one with it off. */
export function perDay(rows: DailyReport[], pick: (row: DailyReport) => number): CurvePoint[] {
  const days = [...new Set(rows.map((row) => row.sim_day))].sort((a, b) => a - b)
  const value = (day: number, on: boolean) => {
    const row = rows.find((r) => r.sim_day === day && r.learning_on === on)
    return row ? pick(row) : null
  }
  return days.map((day) => ({ sim_day: day, regret_on: value(day, true), regret_off: value(day, false) }))
}

const CSV_COLUMNS: [keyof ApprovalRow, string][] = [
  ['sim_day', 'day'], ['sim_hour', 'hour'], ['proposal_id', 'proposal_id'], ['batch_id', 'batch'], ['sku', 'sku'],
  ['agent', 'agent'], ['tier', 'tier'], ['proposed_price', 'proposed_price'], ['final_price', 'final_price'],
  ['override', 'override'], ['approved_by', 'approved_by'], ['lesson_ids', 'lessons'],
]

/** The approvals table as CSV, quoted so a comma in a value never splits a column. */
export function toCsv(rows: ApprovalRow[]): string {
  const cell = (value: unknown) => {
    const text = Array.isArray(value) ? value.join(' ') : value === null || value === undefined ? '' : String(value)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  return [CSV_COLUMNS.map(([, header]) => header).join(','), ...rows.map((row) => CSV_COLUMNS.map(([key]) => cell(row[key])).join(','))].join('\n') + '\n'
}

/** Days that both runs have (D68): totals compare learning on and off over the same days only. */
export function sharedDays(rows: DailyReport[]): Set<number> {
  const on = new Set(rows.filter((row) => row.learning_on).map((row) => row.sim_day))
  return new Set(rows.filter((row) => !row.learning_on && on.has(row.sim_day)).map((row) => row.sim_day))
}

/** "days 1 to 10", or the list when the days have gaps. */
export function dayLabel(days: number[]): string {
  const sorted = [...days].sort((a, b) => a - b)
  if (sorted.length === 0) return 'no days'
  const contiguous = sorted.every((day, i) => i === 0 || day === sorted[i - 1] + 1)
  if (sorted.length === 1) return `day ${sorted[0]}`
  return contiguous ? `days ${sorted[0]} to ${sorted[sorted.length - 1]}` : `days ${sorted.join(', ')}`
}
