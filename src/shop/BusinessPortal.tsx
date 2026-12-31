import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Handshake, Moon, Sunrise } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Badge } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { rupees } from '../format'
import { noteNavigation } from '../motion'
import { LoadError, Page } from '../Page'
import { PictureNote } from '../PictureNote'
import { ProductArt } from '../products/ProductArt'
import { Shell } from '../Shell'
import { useUser } from '../user'
import { shopApi, shopQueries, type Deal, type OrderWindow, type PackItem } from './api'
import { Bargain } from './Bargain'
import { useBasket, useOrderId } from './basket'
import { closing, opening, packSummary, windowKey, withOffers } from './catalogue'
import { OrderList } from './OrderList'
import { RegisterForm } from './RegisterForm'
import { Stepper } from './Stepper'
import '../pages/offers.css' // the speech bubbles

const MAX_PACKS = 100

type PackCardProps = {
  item: PackItem
  count: number
  deal: Deal | undefined
  isNight: boolean
  /** When the window closes, and the agent's offers with it. */
  closesAt: string | null
  onCount: (count: number) => void
  onBargain: () => void
  onTake: () => void
}

function PackCard({ item, count, deal, isNight, closesAt, onCount, onBargain, onTake }: PackCardProps) {
  const isGone = item.packs === 0
  const isAgreed = deal?.status === 'agreed'
  // An agreed price counts only for exactly the agreed packs; the order bar charges the usual price otherwise.
  const isAgreedPrice = isAgreed && (count === 0 || count === deal.packs)
  const canTalk = isNight && !isGone && (!deal || deal.status === 'open' || deal.status === 'final')
  const isOffer = isNight && deal?.origin === 'agent' && (deal.status === 'open' || deal.status === 'final')
  return (
    <li className="pack" data-food={item.category} data-gone={isGone}>
      <div className="pack-art">
        <ProductArt sku={item.sku} size={84} />
        <b>×{item.pack_size}</b>
      </div>
      <div className="product-body">
        <Text weight="semibold">{item.name}</Text>
        <Text type="supporting" color="secondary">Pack of {item.pack_size}</Text>
        <p className="price">
          <strong>{rupees(isAgreedPrice ? deal.asking : item.pack_price)}</strong>
          {isAgreedPrice && <s>{rupees(item.pack_price)}</s>}
        </p>
        <Text type="supporting" color="secondary">
          {isGone ? 'Not enough left for a pack' : `${rupees((isAgreedPrice ? deal.asking : item.pack_price) / item.pack_size)} each, ${rupees(item.unit_price)} in the shop`}
        </Text>
        {isAgreed && (
          <Text type="supporting" weight="semibold">
            {isAgreedPrice
              ? `Agreed for exactly ${deal.packs} ${deal.packs === 1 ? 'pack' : 'packs'}`
              : `The agreed price is for exactly ${deal.packs} ${deal.packs === 1 ? 'pack' : 'packs'}; ${count} ${count === 1 ? 'is' : 'are'} at the usual price`}
          </Text>
        )}
        {isOffer && (
          <div className="agent-offer">
            <Badge label="Offer for you" variant="green" />
            {deal.pitch && <Text type="supporting">{deal.pitch}</Text>}
            <Text type="supporting" weight="semibold">
              {`${deal.packs} ${deal.packs === 1 ? 'pack' : 'packs'} at ${rupees(deal.asking)} a pack`}
            </Text>
            {closesAt && <Text type="supporting" color="secondary">Valid until {closing(closesAt)}</Text>}
          </div>
        )}
        {!isGone && !isAgreed && <Text type="supporting" color="secondary">{item.packs} {item.packs === 1 ? 'pack' : 'packs'} left</Text>}
        <div className="pack-buttons">
          <Stepper name={`packs of ${item.name}`} count={count} max={Math.min(item.packs, MAX_PACKS)} onChange={onCount} />
          {isOffer && <Button label="Take the offer" variant="primary" size="lg" onClick={onTake} />}
          {canTalk && <Button label={deal && !(isOffer && deal.offers_left === 4) ? 'Go on bargaining' : 'Bargain'} icon={<Handshake size={18} aria-hidden />} size="lg" onClick={onBargain} />}
        </div>
      </div>
    </li>
  )
}

function OrderPage({ window }: { window: OrderWindow }) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const navigate = useNavigate()
  const withId = useOrderId()
  const { email } = useUser()
  const { basket, set, clear } = useBasket(`rotbusters:packs:${email}`)
  const [talkingAbout, setTalkingAbout] = useState<string>()
  const packs = useQuery(shopQueries.packs)
  const deals = useQuery(shopQueries.deals)
  const isNight = window.slot === 'night'
  // The B2B agent's offers for tonight (D70): asked once; they come back as deals.
  const offers = useQuery({ ...shopQueries.offers(windowKey(window)), enabled: isNight })
  const tonight = withOffers(deals.data ?? [], isNight ? offers.data ?? [] : [])  // the live deals win, so a taken offer drops out
  const offered = new Set(tonight.filter(({ origin, status }) => origin === 'agent' && (status === 'open' || status === 'final')).map(({ sku }) => sku))
  const { lines, total } = packSummary(packs.data ?? [], basket, tonight)
  const dealOf = (sku: string) => tonight.find((deal) => deal.sku === sku)
  const shown = [...(packs.data ?? [])].sort((a, b) => Number(offered.has(b.sku)) - Number(offered.has(a.sku)))
  const talk = packs.data?.find(({ sku }) => sku === talkingAbout)

  const take = useMutation({
    mutationFn: (deal: Deal) => shopApi.acceptDeal(deal.id),
    onSuccess: (deal) => {
      queryClient.setQueryData<Deal[]>(shopQueries.deals.queryKey, (all = []) => [...all.filter(({ id }) => id !== deal.id), deal])
      set(deal.sku, deal.packs)
      showToast({ body: `${deal.name}: ${deal.packs} ${deal.packs === 1 ? 'pack' : 'packs'} at ${rupees(deal.asking)} added to your order` })
    },
    onError: (error) => showToast({ type: 'error', body: error.message }),
  })

  const place = useMutation({
    mutationFn: () => {
      const order = lines.map(({ item, count, deal, price }) => ({ sku: item.sku, packs: count, pack_price: price, deal_id: deal?.id }))
      return withId(order, (id) => shopApi.orderPacks(id, order))
    },
    onSuccess: (order) => {
      clear()
      showToast({ body: `Order ${order.code} is placed` })
      void queryClient.invalidateQueries({ queryKey: ['business'] })
      noteNavigation('/business/orders')
      void navigate('/business/orders', { viewTransition: true })
    },
    onError: (error) => {
      showToast({ type: 'error', body: error.message })
      void queryClient.invalidateQueries({ queryKey: ['business'] })
    },
  })

  return (
    <Page
      title={isNight ? 'Night order' : 'Morning order'} photo={isNight ? 'team' : 'farmer'}
      intro={isNight
        ? 'What the day has left, in packs. Ask for a better price: our negotiator is here until the window closes.'
        : 'Choose your packs for the day. Collect them from the store and pay at the counter.'}
      stats={[
        { label: window.is_demo ? 'Opened by a manager, closes at' : 'This window closes at', value: window.closes_at ? closing(window.closes_at) : undefined, isHighlight: true },
        { label: 'Products in packs', value: packs.data?.filter((item) => item.packs > 0).length },
        { label: 'Your order', value: rupees(total) },
      ]}
    >
      <LoadError what="the packs" error={packs.error ?? deals.error} />
      {offered.size > 0 && (
        <Banner status="info" title={`Our agent has ${offered.size === 1 ? 'an offer' : `${offered.size} offers`} for you tonight`} description="Food close to its date, at a lower price. Take an offer as it is, or bargain." />
      )}
      {packs.data ? (
        <ul className="packs">
          {shown.map((item) => {
            const deal = dealOf(item.sku)
            return (
              <PackCard
                key={item.sku} item={item} count={Math.min(basket[item.sku] ?? 0, item.packs)} deal={deal}
                isNight={isNight} closesAt={window.closes_at} onCount={(count) => set(item.sku, count)} onBargain={() => setTalkingAbout(item.sku)}
                onTake={() => deal && take.mutate(deal)}
              />
            )
          })}
        </ul>
      ) : packs.isPending && <Skeleton height={420} />}

      {lines.length > 0 && (
        <div className="order-bar">
          <span>
            {lines.map(({ item, count, deal }) => `${count} × ${item.name}${deal ? ' (agreed price)' : ''}`).join(', ')}
          </span>
          <strong>{rupees(total)}</strong>
          <Button label="Place order" variant="primary" size="lg" isLoading={place.isPending} onClick={() => place.mutate()} />
        </div>
      )}
      {talk && (
        <Bargain
          item={talk} deal={dealOf(talk.sku)} count={Math.min(basket[talk.sku] ?? 0, talk.packs)}
          onAgreed={(deal) => set(deal.sku, deal.packs)} onClose={() => setTalkingAbout(undefined)}
        />
      )}
    </Page>
  )
}

function Closed({ window }: { window: OrderWindow }) {
  return (
    <Page
      title="Ordering is closed" photo="farmer"
      intro={`The next window opens ${opening(window.next_opens_at)}.`}
    >
      <ul className="slots">
        <li data-next={window.next_slot === 'morning'}>
          <Sunrise size={32} aria-hidden />
          <h2>5 to 6 am</h2>
          <Text>Order packs for the day at bulk prices.</Text>
        </li>
        <li data-next={window.next_slot === 'night'}>
          <Moon size={32} aria-hidden />
          <h2>10 to 11 pm</h2>
          <Text>Order from what the day has left, and bargain with our negotiator for a better price.</Text>
        </li>
      </ul>
    </Page>
  )
}

function Orders() {
  const orders = useQuery(shopQueries.packOrders)
  return (
    <Page title="My orders" intro="Say the code at the counter to collect an order." photo="team">
      <LoadError what="your orders" error={orders.error} />
      {orders.data ? (
        orders.data.length > 0 ? <OrderList orders={orders.data} /> : (
          <PictureNote skus={['MILK', 'BUN', 'EGGS']} title="No orders yet" text="An order you place in a window appears here with its code." />
        )
      ) : orders.isPending && <Skeleton height={240} />}
    </Page>
  )
}

function Approved({ path }: { path: string }) {
  const open = useQuery(shopQueries.window)
  if (path === '/business/orders') return <Orders />
  if (!open.data) return open.error ? <LoadError what="the ordering window" error={open.error} /> : <Skeleton height={420} />
  // A new window starts from what the shelf has then.
  // Keyed by slot and closing time: a demo window closed and reopened is a new window with new offers.
  return open.data.slot ? <OrderPage key={windowKey(open.data)} window={open.data} /> : <Closed window={open.data} />
}

export function BusinessPortal() {
  const path = useLocation().pathname.replace(/\/$/, '')
  const profile = useQuery(shopQueries.profile)
  const business = profile.data
  const isApproved = business?.status === 'approved'
  const pages = isApproved ? [{ href: '/business', label: 'Order' }, { href: '/business/orders', label: 'My orders' }] : [{ href: '/business', label: 'Registration' }]

  let page: ReactNode
  if (!pages.some(({ href }) => href === path) && business !== undefined) page = <Navigate to="/business" replace />
  else if (isApproved) page = <Approved path={path} />
  else if (business === undefined) page = profile.error ? <LoadError what="your registration" error={profile.error} /> : <Skeleton height={420} />
  else if (business?.status === 'waiting') {
    page = (
      <Page title="Waiting for approval" intro={`We have the papers of ${business.name}.`} photo="grocer">
        <PictureNote
          skus={['MILK', 'BREAD', 'EGGS']} title="A manager is looking at your documents"
          text="Our agent has checked them. This page changes by itself once the manager has decided."
        />
      </Page>
    )
  } else {
    page = (
      <Page
        title="Register your business" photo="grocer"
        intro="Send one identity document and one business proof. Once a manager approves them, you can order in packs."
      >
        {business?.note && <Banner status="warning" title="Your last registration was not approved" description={business.note} />}
        <RegisterForm />
      </Page>
    )
  }
  return <Shell home="/business" pages={pages} current={path}>{page}</Shell>
}
