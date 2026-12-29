import type { ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { rupees } from '../format'
import { ProductArt } from '../products/ProductArt'
import type { Order, OrderItem } from './api'

const STATUS = {
  placing: { label: 'Being placed', variant: 'yellow' },
  placed: { label: 'Ready to collect', variant: 'green' },
  failed: { label: 'Nothing left', variant: 'red' },
  collected: { label: 'Collected', variant: 'neutral' },
} as const

const when = (time: string) =>
  new Date(time).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

function amount({ units, missing, pack_size }: OrderItem) {
  if (units === 0) return 'sold out before your order'
  const got = pack_size ? `${units / pack_size} × pack of ${pack_size}` : `${units}`
  return missing > 0 ? `${got} (${missing} fewer than asked)` : got
}

type OrderListProps = {
  orders: Order[]
  /** Staff see who ordered, and get a button. */
  footer?: (order: Order) => ReactNode
}

export function OrderList({ orders, footer }: OrderListProps) {
  return (
    <ul className="orders">
      {orders.map((order) => (
        <li key={order.id} className="order" data-over={order.status === 'collected'}>
          <HStack gap={3} vAlign="center" wrap="wrap">
            <Heading level={3}>{order.code}</Heading>
            <Badge {...STATUS[order.status]} />
            <Text type="supporting" color="secondary">{when(order.created_at)}</Text>
          </HStack>
          <ul>
            {order.items.map((item) => (
              <li key={item.sku}>
                <ProductArt sku={item.sku} size={40} />
                <span>
                  <Text weight="semibold">{item.name}</Text>
                  <Text type="supporting" color="secondary">{amount(item)}</Text>
                </span>
                <Text hasTabularNumbers>{rupees(item.total)}</Text>
              </li>
            ))}
          </ul>
          <p className="total"><span>Total</span><strong>{rupees(order.total)}</strong></p>
          {footer?.(order)}
        </li>
      ))}
    </ul>
  )
}
