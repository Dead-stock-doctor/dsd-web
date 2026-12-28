import { useFood } from '../batches'
import { ProductArt } from './ProductArt'

/** A product's picture on the colour of its kind of food. */
export function FoodTile({ sku, size }: { sku: string; size: number }) {
  return (
    <span className="food-tile" data-food={useFood(sku)}>
      <ProductArt sku={sku} size={size} />
    </span>
  )
}
