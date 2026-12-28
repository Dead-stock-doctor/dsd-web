import type { Shelved } from '../../day'
import { isReduced, percent, rupees } from '../../format'
import { ProductArt } from '../../products/ProductArt'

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
            </div>
          </li>
        )
      })}
    </ul>
  )
}
