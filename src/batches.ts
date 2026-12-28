import { useQuery } from '@tanstack/react-query'
import { queries } from './queries'

/** Inventory knows the product names, the units and the hours left. */
export const useBatches = () => useQuery(queries.batches)
export const useBatch = (id: string) => useBatches().data?.find((batch) => batch.batch_id === id)

export function useProductName() {
  const batches = useBatches().data
  return (sku: string) => batches?.find((batch) => batch.sku === sku)?.name ?? sku
}

/** The kind of food, which sets its colour: see `data-food` in index.css. */
export const useFood = (sku: string) => useBatches().data?.find((batch) => batch.sku === sku)?.category ?? ''
