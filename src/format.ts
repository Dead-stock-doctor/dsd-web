import type { Offer } from './api'

const rupeeFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  trailingZeroDisplay: 'stripIfInteger',
})

export const rupees = (value: number) => rupeeFormat.format(value)

/** For headline totals, where the paise are only noise. */
export const wholeRupees = (value: number) => rupees(Math.round(value))

export const percent = (fraction: number) => `${Math.round(fraction * 100)}%`

/** "50% off", or "full price" for none. */
export const discount = (fraction: number) => (fraction > 0 ? `${percent(fraction)} off` : 'full price')

export const sentence = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

/** Whether a price went down by enough to show. */
export const isReduced = (from: number, to: number) => from > 0 && 1 - to / from > 0.0005

/** The total discount from the original price, for example "20% off". */
export function cut(from: number, to: number): string {
  return isReduced(from, to) ? `${percent(1 - to / from)} off` : 'no change'
}

const AGENTS: Record<string, string> = {
  shelf_price: 'Shelf price',
  bundle: 'Bundle',
  loyalty: 'Loyalty',
  b2b: 'B2B',
}

export const agentName = (agent: string | null) => (agent ? (AGENTS[agent] ?? agent) : 'Unknown')

/**
 * The bandit's reason names the price it asked for. The rules never raise a price, so the
 * decision can be lower; without this line the two numbers look like a mistake.
 */
export function heldNote(reason: string, price: number): string | null {
  const asked = Number(/^Mark down \d+% to Rs (\d+(?:\.\d+)?)/.exec(reason)?.[1])
  return asked > price ? `Stays at ${rupees(price)}: a price is never raised again.` : null
}

/** "[young_families] Fresh milk today" names the members it is for; a café deal starts with the café. */
export function offerText(rationale: string): { audience: string | null; text: string } {
  const [, segment, rest] = /^\s*\[([a-z_]+)\]\s*(.*)$/s.exec(rationale) ?? []
  if (segment) return { audience: segment.replaceAll('_', ' '), text: rest }
  // "Brewhouse Café (cafe_brewhouse), 30 units": the id is for the services, not for people.
  return { audience: null, text: rationale.replace(/ \([a-z]+(?:_[a-z]+)+\)/, '') }
}

const OFFER_STATUS = {
  open: { label: 'Open', variant: 'blue' },
  accepted: { label: 'Accepted', variant: 'green' },
  declined: { label: 'Declined', variant: 'yellow' },
  revoked: { label: 'Sold out', variant: 'neutral' },
} as const

/** An offer lasts for its day, so one nobody took by then has ended. */
export const offerStatus = (offer: Pick<Offer, 'status' | 'sim_day'>, today: number) =>
  offer.status === 'open' && offer.sim_day < today
    ? ({ label: 'Ended', variant: 'neutral' } as const)
    : OFFER_STATUS[offer.status]

export const FOOD: Record<string, string> = {
  dairy: 'dairy',
  bakery: 'baked goods',
  produce: 'fruit and vegetables',
  meat: 'meat and fish',
  pantry: 'pantry items',
}

const WEATHER: Record<string, string> = { rain: 'rainy day', hot: 'hot day', clear: 'clear day' }

/** "dairy | 6-12h to expiry | rain | event=none | payday=no" as words; unknown parts stay as they are. */
export function situation(text: string): string {
  const parts = text.split(' | ').flatMap((part) => {
    if (part === 'event=none' || part === 'payday=no') return []
    if (part === 'payday=yes') return ['payday']
    if (part.startsWith('event=')) return [part.slice('event='.length)]
    return [FOOD[part] ?? WEATHER[part] ?? part.replace(/^(\d+)-(\d+)h to expiry$/, '$1 to $2 hours left')]
  })
  return sentence(parts.join(', '))
}

export function timeLeft(hours: number): string {
  if (hours <= 0) return 'expired'
  return hours < 48 ? `${Math.round(hours)} h left` : `${Math.round(hours / 24)} days left`
}

export function average(values: number[]): number | null {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
}

/** Mean of Beta(alpha, beta): how often the lesson has helped. */
export const confidence = (alpha: number, beta: number) => alpha / (alpha + beta)
