import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { wholeRupees } from '../format'
import { LoadError, Page } from '../Page'
import { PictureNote } from '../PictureNote'
import { shopApi, shopQueries, type Order } from '../shop/api'
import { OrderList } from '../shop/OrderList'
import '../shop/shop.css'
import { useUser } from '../user'

function Footer({ order }: { order: Order }) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const user = useUser()
  const handOver = useMutation({
    mutationFn: () => shopApi.handOver(order.id),
    onSuccess: () => {
      showToast({ body: `Order ${order.code} was handed over` })
      return queryClient.invalidateQueries({ queryKey: shopQueries.allOrders.queryKey })
    },
    onError: (error) => showToast({ type: 'error', body: error.message }),
  })
  return (
    <HStack gap={3} vAlign="center" wrap="wrap">
      <Badge label={order.kind === 'business' ? 'Business' : 'Customer'} variant={order.kind === 'business' ? 'purple' : 'blue'} />
      <Text type="supporting" color="secondary">{order.name ?? order.email}</Text>
      {order.status === 'placed' && user.role === 'manager' && (
        <Button label="Paid and handed over" isLoading={handOver.isPending} onClick={() => handOver.mutate()} />
      )}
    </HStack>
  )
}

/** What customers and businesses ordered on the web, ready first. */
export function Orders() {
  const orders = useQuery(shopQueries.allOrders)
  const rows = orders.data && [...orders.data].sort((a, b) => Number(a.status === 'collected') - Number(b.status === 'collected'))
  const waiting = rows?.filter(({ status }) => status === 'placed')
  return (
    <Page
      title="Orders" photo="team"
      intro="Orders from the shop and from businesses. Take the payment at the counter, then mark the order as handed over."
      stats={[
        { label: 'Ready to collect', value: waiting?.length, isHighlight: !!waiting?.length },
        { label: 'To be paid', value: waiting && wholeRupees(waiting.reduce((sum, { total }) => sum + total, 0)) },
        { label: 'From businesses', value: rows?.filter(({ kind }) => kind === 'business').length },
      ]}
    >
      <LoadError what="the orders" error={orders.error} />
      {rows ? (
        rows.length > 0 ? <OrderList orders={rows} footer={(order) => <Footer order={order} />} /> : (
          <PictureNote skus={['BREAD', 'BANANA', 'CHEESE']} title="No orders yet" text="An order from a customer or a business appears here." />
        )
      ) : orders.isPending && <Skeleton height={240} />}
    </Page>
  )
}
