const rupeeFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  trailingZeroDisplay: 'stripIfInteger',
})

export const rupees = (value: number) => rupeeFormat.format(value)

export const percent = (fraction: number) => `${Math.round(fraction * 100)}%`

/** The total discount from the original price, for example "20% off". */
export function cut(from: number, to: number): string {
  const fraction = from > 0 ? 1 - to / from : 0
  return fraction > 0.0005 ? `${percent(fraction)} off` : 'no change'
}

const AGENTS: Record<string, string> = {
  shelf_price: 'Shelf price',
  bundle: 'Bundle',
  loyalty: 'Loyalty',
  b2b: 'B2B',
}

export const agentName = (agent: string | null) => (agent ? (AGENTS[agent] ?? agent) : 'Unknown')

/** Mean of Beta(alpha, beta): how often the lesson has helped. */
export const confidence = (alpha: number, beta: number) => alpha / (alpha + beta)
