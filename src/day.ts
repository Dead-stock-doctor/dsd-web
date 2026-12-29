import type { Batch, Label, Proposal } from './api'
import { isReduced } from './format'

/** What one decision did to the shelf: a lower price, a new kit, or nothing. */
export type Mark = {
  row: Proposal
  price: number
  isLower: boolean
  kind: 'cut' | 'kit' | 'kept'
  by: 'auto' | 'manager'
}

export type ProductDay = { batchId: string; sku: string; listPrice: number; price: number; marks: Mark[] }

/** An offer or a café deal goes to a few people and never changes the shelf price. */
export const isPrivate = (row: Proposal) => row.action === 'offer' || row.action === 'b2b_deal'
const byTime = (a: Proposal, b: Proposal) => a.sim_day - b.sim_day || a.sim_hour - b.sim_hour

export const lastDay = (rows: { sim_day: number }[]) => Math.max(0, ...rows.map((row) => row.sim_day))

/** One line per batch for a day, the deepest cut first. Offers are left out: they never change the shelf price. */
export function productDays(rows: Proposal[], day: number): ProductDay[] {
  const days = new Map<string, ProductDay>()
  for (const row of rows.filter((row) => !isPrivate(row) && row.sim_day <= day).sort(byTime)) {
    const line = days.get(row.batch_id) ?? {
      batchId: row.batch_id, sku: row.sku, listPrice: row.list_price, price: row.list_price, marks: [],
    }
    const price = row.price ?? line.price
    // Earlier days only set the price this day started from.
    if (row.sim_day === day) {
      const isLower = isReduced(line.price, price)
      const kind = row.action === 'bundle' ? 'kit' : isLower ? 'cut' : 'kept'
      line.marks.push({ row, price, isLower, kind, by: row.status === 'auto' ? 'auto' : 'manager' })
    }
    line.price = price
    days.set(row.batch_id, line)
  }
  const left = ({ price, listPrice }: ProductDay) => price / listPrice
  return [...days.values()].filter(({ marks }) => marks.length > 0).sort((a, b) => left(a) - left(b))
}

export type Shelved = { batch: Batch; price: number }

/** What a shopper can buy now: sold-out and expired batches keep a label, but there is nothing behind it. */
export function onSale(labels: Label[], batches: Batch[]): Shelved[] {
  const priceOf = new Map(labels.map(({ batch_id, price }) => [batch_id, price]))
  // Food restocked during the day has no label until the next morning; shoppers pay the batch's own price.
  return batches
    .filter(({ status }) => status === 'active')
    .map((batch) => ({ batch, price: priceOf.get(batch.batch_id) ?? batch.price }))
    .sort((a, b) => a.price / a.batch.list_price - b.price / b.batch.list_price)
}
