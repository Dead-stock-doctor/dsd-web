/**
 * The price rules from services/orchestrator/app/guardrails.py, for one example product.
 * Only the "Try the rules" demo uses this; real decisions are always made by the orchestrator.
 */
export const EXAMPLE = { name: 'Milk, 1 litre', list: 60, cost: 38, floor: 30 }
export const MAX_CUT = 0.5
export const AUTO_MAX_CUT = 0.3
export const BELOW_COST_HOURS = 6
const STEP = 0.05
const EPS = 1e-9

export type Outcome = {
  price: number
  discount: number
  /** The rules allowed less than what was asked for. */
  isHeld: boolean
  tier: 'keep' | 'auto' | 'manager'
}

export function decide(asked: number, hoursLeft: number): Outcome {
  const { list, cost, floor } = EXAMPLE
  const lowest = Math.max(
    hoursLeft <= BELOW_COST_HOURS ? floor : Math.max(cost, floor),
    list * (1 - MAX_CUT),
  )
  const deepest = Math.floor((1 - lowest / list) / STEP + EPS) * STEP
  const discount = Math.min(asked, deepest)
  return {
    price: Math.round(list * (1 - discount) * 100) / 100,
    discount,
    isHeld: asked > deepest + EPS,
    tier: discount < EPS ? 'keep' : discount > AUTO_MAX_CUT + EPS ? 'manager' : 'auto',
  }
}
