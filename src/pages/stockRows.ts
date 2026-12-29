import type { Batch } from '../api'

export type StockRow = {
  sku: string
  name: string
  category: string
  /** On sale now, in every batch together. */
  units: number
  original: number
  /** The lowest price on the shelf; the original when nothing is there. */
  price: number
  /** Hours until the first units expire; null when there are none. */
  hoursLeft: number | null
}

/** One row per product, those in stock first. Every product has had a delivery, so none is missing. */
export function stockRows(batches: Batch[]): StockRow[] {
  const bySku = new Map<string, Batch[]>()
  for (const batch of batches) bySku.set(batch.sku, [...(bySku.get(batch.sku) ?? []), batch])
  return [...bySku.values()]
    .map((all) => {
      const live = all.filter(({ status }) => status === 'active')
      const { sku, name, category, list_price } = all[all.length - 1]
      return {
        sku, name, category, original: list_price,
        units: live.reduce((sum, { units }) => sum + units, 0),
        price: live.length ? Math.min(...live.map(({ price }) => price)) : list_price,
        hoursLeft: live.length ? Math.min(...live.map(({ hours_to_expiry }) => hours_to_expiry)) : null,
      }
    })
    .sort((a, b) => Number(a.units === 0) - Number(b.units === 0) || a.name.localeCompare(b.name))
}
