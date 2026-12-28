import type { Proposal } from './api'
import { heldNote, offerText, rupees } from './format'

const FOOD: Record<string, string> = {
  dairy: 'dairy',
  bakery: 'baked goods',
  produce: 'fruit and vegetables',
  meat: 'meat and fish',
  pantry: 'pantry items',
}

/** "0-6" as "0 to 6 hours", "24+" as "more than 24 hours". */
const hours = (bucket: string) =>
  bucket.endsWith('+') ? `more than ${bucket.slice(0, -1)} hours` : `${bucket.replace('-', ' to ')} hours`

/**
 * The shelf-price agent writes for engineers: "posterior mean 0.80" is how sure it is that this discount
 * is the best one (D41). At 0.5 or less it has too little experience to say, so it is trying things out.
 */
function shelfReason(text: string): string | null {
  const match = /^Mark down (\d+)% to Rs [\d.]+: (\w+) with ([\d+-]+)h\+? to expiry, posterior mean ([\d.]+)/.exec(text)
  if (!match) return null
  const [, cut, category, bucket, mean] = match
  const goods = `${FOOD[category] ?? category} with ${hours(bucket)} left`
  const choice = cut === '0' ? 'Full price' : `${cut}% off`
  return Number(mean) > 0.5
    ? `${choice} looks best for ${goods}. The agent is about ${Math.round(Number(mean) * 100)}% sure.`
    : `Trying ${choice.toLowerCase()} for ${goods}. The agent is still learning what works here.`
}

const list = (names: string[]) =>
  names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : (names[0] ?? '')

/** Why a price was proposed, in shop words. The agent's own text stays available beside it. */
export function plainReason(row: Proposal, productName: (sku: string) => string): { title: string | null; text: string } {
  if (row.action === 'bundle') {
    const others = row.items.filter((sku) => sku !== row.sku).map(productName)
    const name = /^([^:.]{3,60}):/.exec(row.rationale)?.[1] ?? 'Ready-made kit'
    const price = row.bundle_price === null ? '' : ` for ${rupees(row.bundle_price)}`
    return { title: name, text: `Sold together with ${list(others)}${price}.` }
  }
  const held = row.price === null ? null : heldNote(row.rationale, row.price)
  return { title: null, text: held ?? shelfReason(row.rationale) ?? offerText(row.rationale).text }
}

/** `tried` is the discount a batch ended the day on; `best` is one discount replayed for the whole day. */
export type PastResult = { day: number; tried: number; earned: number; best: number; couldEarn: number }

/** One line of a lesson's evidence, or null when it is worded some other way. */
export function pastResult(line: string): PastResult | null {
  const match =
    /^day (\d+) batch \S+: (?:(\d+)% off|no markdown) earned Rs (\d+(?:\.\d+)?); (\d+)% would have earned Rs (\d+(?:\.\d+)?)/.exec(line)
  if (!match) return null
  const [day, tried, earned, best, couldEarn] = match.slice(1).map((part) => Number(part ?? 0))
  return { day, tried: tried / 100, earned, best: best / 100, couldEarn }
}
