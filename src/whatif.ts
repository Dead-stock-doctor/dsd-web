/** What-if (D67): sums, margin and the preset comparison. Every number comes from the simulator or a recorded run. */
import {
  api,
  type OutcomeView,
  type ScenarioRequest,
  type ScenarioResponse,
  type WhatIfAction,
  type WhatIfPresetName,
  type WhatIfScenario,
} from './api'

export const OPEN_HOUR = 8
export const LAST_HOUR = 21
export const MAX_DISCOUNT = 0.9
export const MAX_SCENARIOS = 3

/** One batch's day: what sold, what it earned and what was thrown away. */
export type Line = { batch_id: string; revenue: number; units_sold: number; units_wasted: number }

export type Totals = {
  units_sold: number
  revenue: number
  units_wasted: number
  /** Null when a batch's unit cost is not known. */
  waste_value: number | null
  /** Revenue minus the cost of the units sold and wasted (units carried over are still stock). */
  margin: number | null
}

const round2 = (value: number) => Math.round(value * 100) / 100

export function totals(lines: Line[], costs: ReadonlyMap<string, number>): Totals {
  let units_sold = 0
  let revenue = 0
  let units_wasted = 0
  let waste: number | null = 0
  let margin: number | null = 0
  for (const line of lines) {
    units_sold += line.units_sold
    revenue += line.revenue
    units_wasted += line.units_wasted
    const cost = costs.get(line.batch_id)
    if (cost === undefined) {
      waste = null
      margin = null
      continue
    }
    if (waste !== null) waste += line.units_wasted * cost
    if (margin !== null) margin += line.revenue - (line.units_sold + line.units_wasted) * cost
  }
  return {
    units_sold,
    revenue: round2(revenue),
    units_wasted,
    waste_value: waste === null ? null : round2(waste),
    margin: margin === null ? null : round2(margin),
  }
}

export const simulatedLines = (response: ScenarioResponse): Line[] =>
  response.batches.map(({ batch_id, simulated }) => ({ batch_id, ...simulated }))

export const actualLines = (response: ScenarioResponse): Line[] =>
  response.batches.map(({ batch_id, actual }) => ({ batch_id, ...actual }))

export const carried = (response: ScenarioResponse, side: 'simulated' | 'actual') =>
  response.batches.reduce((sum, batch) => sum + batch[side].units_carried, 0)

export const PRESETS: Record<WhatIfPresetName, { label: string; source: string }> = {
  actual: { label: 'What the system actually did', source: 'Recorded run, learning on' },
  never_discount: { label: 'Never discount', source: 'Replayed at full price, no offers or deals' },
  thirty_at_14: { label: '30% off every at-risk batch at 14:00', source: 'Replayed from 14:00' },
  learning_off: { label: 'Learning off', source: 'Recorded run, learning off' },
}

export type PresetRow = { key: WhatIfPresetName; label: string; source: string; lines: Line[] | null; note?: string }

/** "At risk": the system acted on the batch that day (the watchdog's checkpoints have no API). */
export const isAtRisk = (outcome: OutcomeView) => outcome.actions.length > 0

/**
 * The four presets over one day's finished batches. The two replays cover the batches the learning-on run finished
 * that day; "30% off" replays only the at-risk ones and keeps the others as recorded.
 */
export async function loadPresets(day: number): Promise<PresetRow[]> {
  const [on, off] = await Promise.all([api.outcomes(day, true), api.outcomes(day, false)])
  const row = (key: WhatIfPresetName, lines: Line[] | null, note?: string): PresetRow => ({
    key, ...PRESETS[key], lines, note,
  })
  const offRow = row('learning_off', off.length ? off : null,
    off.length ? `${off.length} batches finished that day` : 'Not recorded for this day')
  if (on.length === 0) {
    const none = `No batch finished on day ${day} in the learning-on run`
    return [row('actual', null, none), row('never_discount', null, none), row('thirty_at_14', null, none), offRow]
  }
  const atRisk = on.filter(isAtRisk)
  const never = await api.scenario({
    sim_day: day, actions: on.map(({ batch_id }) => ({ batch_id, discount: 0 })), real_offers: false,
  })
  const thirty = atRisk.length
    ? await api.scenario({
        sim_day: day, actions: atRisk.map(({ batch_id }) => ({ batch_id, discount: 0.3, from_hour: 14 })),
      })
    : null
  const rest = on.filter((outcome) => !isAtRisk(outcome))
  return [
    row('actual', on, `${on.length} batches finished that day`),
    row('never_discount', simulatedLines(never), `The same ${on.length} batches`),
    row('thirty_at_14', [...(thirty ? simulatedLines(thirty) : []), ...rest],
      atRisk.length ? `${atRisk.length} at-risk batches replayed, the rest as recorded` : 'No batch was at risk that day'),
    offRow,
  ]
}

/** One scenario as the form holds it. */
export type ScenarioForm = {
  day: number
  target: 'batch' | 'category'
  batch: string
  category: string
  hour: number
  action: WhatIfAction
  /** Whole percent, 0 to 90. */
  percent: number
}

export const ACTIONS: Record<WhatIfAction, string> = {
  discount: 'Shelf discount',
  bundle: 'Bundle',
  offer: 'Loyalty offer',
}

/** A bundle has no demand model of its own (D33): it is simulated as a price cut on the batch. */
export function toRequest(form: ScenarioForm): ScenarioRequest {
  const target = form.target === 'batch' ? { batch_id: form.batch } : { category: form.category }
  return {
    sim_day: form.day,
    actions: [{
      ...target,
      discount: Math.round(form.percent) / 100,
      from_hour: form.hour,
      channel: form.action === 'offer' ? 'offer' : 'shelf',
    }],
  }
}

export const isComplete = (form: ScenarioForm) =>
  (form.target === 'batch' ? form.batch !== '' : form.category !== '') &&
  form.hour >= OPEN_HOUR && form.hour <= LAST_HOUR && form.percent >= 0 && form.percent <= MAX_DISCOUNT * 100

export const fromParsed = (scenario: WhatIfScenario): ScenarioForm => ({
  day: scenario.sim_day,
  target: scenario.batch_id ? 'batch' : 'category',
  batch: scenario.batch_id ?? '',
  category: scenario.category ?? '',
  hour: scenario.hour,
  action: scenario.action,
  percent: Math.round(scenario.discount * 100),
})

export const hourText = (hour: number) => `${String(hour).padStart(2, '0')}:00`

/** The parsed question in words, for the manager to check before it runs. */
export function describe(scenario: WhatIfScenario): [string, string][] {
  return [
    ['Day', String(scenario.sim_day)],
    [scenario.batch_id ? 'Batch' : 'Category', scenario.batch_id ?? scenario.category ?? ''],
    ['From', hourText(scenario.hour)],
    ['Action', ACTIONS[scenario.action]],
    ['Discount', `${Math.round(scenario.discount * 100)}%`],
  ]
}
