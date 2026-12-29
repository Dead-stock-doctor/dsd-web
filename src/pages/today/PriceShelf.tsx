import type { Shelved } from '../../day'
import { isReduced, percent, rupees } from '../../format'
import { ProductArt } from '../../products/ProductArt'

/** So few units that they may be gone within the hour. */
const LOW = 5

export function PriceShelf({ items }: { items: Shelved[] }) {
  return (
    <ul className="board">
      {items.map(({ batch, price }) => {
        const isCut = isReduced(batch.list_price, price)
        return (
          <li key={batch.batch_id} data-food={batch.category}>
            <ProductArt sku={batch.sku} size={92} />
            {isCut && <span className="sticker">{percent(1 - price / batch.list_price)}<small>off</small></span>}
            <div className="shelf-label">
              <span>{batch.name}</span>
              <strong>{rupees(price)}</strong>
              {isCut && <s>{rupees(batch.list_price)}</s>}
              <small data-low={batch.units <= LOW}>{batch.units} left</small>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
