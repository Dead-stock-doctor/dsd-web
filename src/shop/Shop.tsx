import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search, ShoppingBasket } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { VStack } from '@astryxdesign/core/VStack'
import type { Photo } from '../Backdrop'
import { isReduced, percent, rupees } from '../format'
import { noteNavigation } from '../motion'
import { LoadError, Page } from '../Page'
import { PictureNote } from '../PictureNote'
import { ProductArt } from '../products/ProductArt'
import { RouterLink } from '../RouterLink'
import { Shell } from '../Shell'
import { useUser } from '../user'
import { shopApi, shopQueries, type AddOn, type ShopItem } from './api'
import { useBasket, useOrderId, type Basket } from './basket'
import { bestDeals, CATEGORIES, LOW_STOCK, search, summary } from './catalogue'
import { OrderList } from './OrderList'
import { Stepper } from './Stepper'

const MAX_UNITS = 50 // the most the server takes of one product in one order

type ShopProps = { items: ShopItem[] | undefined; basket: Basket; set: (sku: string, count: number) => void }

function ProductCard({ item, count, onCount }: { item: ShopItem; count: number; onCount: (count: number) => void }) {
  const isDeal = isReduced(item.list_price, item.price)
  const isGone = item.units === 0
  return (
    <li className="product" data-food={item.category} data-gone={isGone}>
      <div className="product-top">
        <ProductArt sku={item.sku} size={108} />
        {isDeal && !isGone && <span className="sticker">{percent(1 - item.price / item.list_price)}<small>off</small></span>}
      </div>
      <div className="product-body">
        <Text weight="semibold">{item.name}</Text>
        <p className="price">
          <strong>{rupees(item.price)}</strong>
          {isDeal && !isGone && <s>{rupees(item.list_price)}</s>}
        </p>
        <Text type="supporting" color="secondary">
          {isGone ? 'Back soon' : item.is_last_day ? 'Best eaten today' : item.units <= LOW_STOCK ? `Only ${item.units} left` : 'In stock'}
        </Text>
        <Stepper name={item.name} count={Math.min(count, item.units)} max={Math.min(item.units, MAX_UNITS)} onChange={onCount} />
      </div>
    </li>
  )
}

const Products = ({ items, basket, set }: ShopProps & { items: ShopItem[] }) => (
  <ul className="products">
    {items.map((item) => (
      <ProductCard key={item.sku} item={item} count={basket[item.sku] ?? 0} onCount={(count) => set(item.sku, count)} />
    ))}
  </ul>
)

function Section({ title, more, children }: { title: string; more?: ReactNode; children: ReactNode }) {
  return (
    <VStack gap={4} as="section">
      <div className="section-head"><Heading level={2}>{title}</Heading>{more}</div>
      {children}
    </VStack>
  )
}

function Categories({ items }: { items: ShopItem[] }) {
  return (
    <ul className="categories">
      {CATEGORIES.map(({ id, label, art }) => (
        <li key={id} data-food={id}>
          <RouterLink href={`/shop/category/${id}`}>
            <ProductArt sku={art} size={76} />
            <strong>{label}</strong>
            <small>{items.filter((item) => item.category === id && item.units > 0).length} in stock</small>
          </RouterLink>
        </li>
      ))}
    </ul>
  )
}

function ShopHome({ items, ...rest }: ShopProps) {
  const [words, setWords] = useState('')
  const found = items && search(items, words)
  const deals = items && bestDeals(items)
  const picks = items?.filter((item) => item.is_top_pick)
  return (
    <Page
      title="Fresh today"
      intro="Order now and collect from the store. Food that must go soon costs less."
      photo="harvest"
      stats={[
        { label: 'Products in stock', value: items?.filter((item) => item.units > 0).length },
        { label: 'On offer now', value: deals?.length, isHighlight: !!deals?.length },
        { label: 'Biggest saving', value: deals && (deals[0] ? percent(1 - deals[0].price / deals[0].list_price) : '–') },
      ]}
    >
      <TextInput
        label="Search the shop" isLabelHidden placeholder="Search for milk, bread, fruit…" type="search" size="lg" width="100%"
        startIcon={Search} hasClear value={words} onChange={setWords}
      />
      {!items || !deals || !picks || !found ? <Skeleton height={420} /> : words.trim() ? (
        <Section title={`${found.length} ${found.length === 1 ? 'product' : 'products'} found`}>
          {found.length > 0 ? <Products items={found} {...rest} /> : (
            <PictureNote skus={['TOMATO', 'EGGS', 'PASTA']} title="Nothing by that name" text="Try a shorter word, or look through the categories." />
          )}
        </Section>
      ) : (
        <>
          <Section title="Shop by category"><Categories items={items} /></Section>
          {deals.length > 0 && (
            <Section title="Offers and deals" more={<RouterLink href="/shop/deals">See all</RouterLink>}>
              <Products items={deals.slice(0, 5)} {...rest} />
            </Section>
          )}
          {picks.length > 0 && <Section title="Top picks this week"><Products items={picks} {...rest} /></Section>}
          <Section title="Everything"><Products items={items} {...rest} /></Section>
        </>
      )}
    </Page>
  )
}

function Deals({ items, ...rest }: ShopProps) {
  const deals = items && bestDeals(items)
  return (
    <Page
      title="Offers and deals" photo="team"
      intro="Good food with less time left, at a lower price. The biggest savings come first."
    >
      {!deals ? <Skeleton height={320} /> : deals.length > 0 ? <Products items={deals} {...rest} /> : (
        <PictureNote skus={['CAKE', 'BERRIES', 'CHEESE']} title="No offers right now" text="Prices come down through the day as food gets closer to its date. Look again later." />
      )}
    </Page>
  )
}

const PHOTOS: Record<string, Photo> = { produce: 'harvest', meat: 'poultry', bakery: 'team', dairy: 'farmer', pantry: 'grocer' }

function Category({ id, items, ...rest }: ShopProps & { id: string }) {
  const category = CATEGORIES.find((known) => known.id === id)
  if (!category) return <Navigate to="/shop" replace />
  return (
    <Page title={category.label} intro={category.intro} photo={PHOTOS[id]}>
      <nav className="chips" aria-label="Categories">
        {CATEGORIES.map((other) => (
          <RouterLink key={other.id} href={`/shop/category/${other.id}`} aria-current={other.id === id ? 'page' : undefined}>
            {other.label}
          </RouterLink>
        ))}
      </nav>
      {items ? <Products items={items.filter((item) => item.category === id)} {...rest} /> : <Skeleton height={320} />}
    </Page>
  )
}

function AddOnCard({ offer, isTaken, onChange }: { offer: AddOn; isTaken: boolean; onChange: (isTaken: boolean) => void }) {
  return (
    <section className="add-on" data-food={offer.category} aria-label="Low-price extra">
      <span className="food-tile"><ProductArt sku={offer.sku} size={72} /></span>
      <div>
        <Text type="supporting" color="secondary">Goes well with {offer.goes_with}</Text>
        <Heading level={2}>{isTaken ? `${offer.name} added` : `Add ${offer.name}`}</Heading>
        <p className="price"><strong>{rupees(offer.price)}</strong> <s>{rupees(offer.usual_price)}</s></p>
        <Text type="supporting" color="secondary">Best eaten soon. One per order.</Text>
      </div>
      <Button
        label={isTaken ? 'Remove' : `Add for ${rupees(offer.price)}`} variant={isTaken ? 'secondary' : 'primary'}
        onClick={() => onChange(!isTaken)}
      />
    </section>
  )
}

function BasketPage({ items, basket, set, clear }: ShopProps & { clear: () => void }) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const navigate = useNavigate()
  const withId = useOrderId()
  const { lines, total, saved } = summary(items ?? [], basket)
  const [taken, setTaken] = useState<string | null>(null)
  const addOn = useQuery(shopQueries.addOn(lines.map(({ item, count }) => ({ sku: item.sku, units: count })), taken))
  const offer = addOn.data
  const extra = offer && offer.sku === taken ? offer : null
  const extraSaved = extra ? extra.usual_price - extra.price : 0
  const place = useMutation({
    mutationFn: () => {
      const order = lines.map(({ item, count }) => ({ sku: item.sku, units: count, price: item.price }))
      const chosen = extra && { sku: extra.sku, price: extra.price }
      return withId([order, chosen], (id) => shopApi.order(id, order, chosen))
    },
    onSuccess: (order) => {
      clear()
      showToast({ body: `Order ${order.code} is placed` })
      void queryClient.invalidateQueries({ queryKey: ['shop'] })
      noteNavigation('/shop/orders')
      void navigate('/shop/orders', { viewTransition: true })
    },
    onError: (error) => {
      showToast({ type: 'error', body: error.message })
      void queryClient.invalidateQueries({ queryKey: ['shop'] })
    },
  })
  return (
    <Page title="Your basket" intro="Pay at the counter when you collect. Nothing is charged here." photo="grocer">
      {!items ? <Skeleton height={240} /> : lines.length === 0 ? (
        <PictureNote skus={['BANANA', 'BREAD', 'MILK']} title="Your basket is empty" text="Add something from the shop and it will wait here." />
      ) : (
        <div className="checkout">
          <div className="basket-side">
            <ul className="basket">
              {lines.map(({ item, count }) => (
                <li key={item.sku} data-food={item.category}>
                  <span className="food-tile"><ProductArt sku={item.sku} size={56} /></span>
                  <div>
                    <Text weight="semibold">{item.name}</Text>
                    <Text type="supporting" color="secondary">
                      {rupees(item.price)} each{(basket[item.sku] ?? 0) > count ? `, only ${count} left` : ''}
                    </Text>
                  </div>
                  <Stepper name={item.name} count={count} max={Math.min(item.units, MAX_UNITS)} onChange={(next) => set(item.sku, next)} />
                  <strong>{rupees(count * item.price)}</strong>
                </li>
              ))}
            </ul>
            {offer && <AddOnCard offer={offer} isTaken={extra !== null} onChange={(isTaken) => setTaken(isTaken ? offer.sku : null)} />}
          </div>
          <div className="bill">
            {extra && <p><span>{extra.name}</span><strong>{rupees(extra.price)}</strong></p>}
            {saved + extraSaved > 0 && <p><span>You save</span><strong>{rupees(saved + extraSaved)}</strong></p>}
            <p className="total"><span>To pay</span><strong>{rupees(total + (extra?.price ?? 0))}</strong></p>
            <Button label="Place order" variant="primary" size="lg" width="100%" isLoading={place.isPending} isDisabled={taken !== null && addOn.isPlaceholderData} onClick={() => place.mutate()} />
          </div>
        </div>
      )}
    </Page>
  )
}

function MyOrders() {
  const orders = useQuery(shopQueries.orders)
  return (
    <Page title="My orders" intro="Say the code at the counter to collect an order." photo="team">
      <LoadError what="your orders" error={orders.error} />
      {orders.data ? (
        orders.data.length > 0 ? <OrderList orders={orders.data} /> : (
          <PictureNote skus={['SALAD', 'EGGS', 'CURD']} title="No orders yet" text="An order you place appears here with its code." />
        )
      ) : orders.isPending && <Skeleton height={240} />}
    </Page>
  )
}

const PAGES = [
  { href: '/shop', label: 'Home' },
  { href: '/shop/deals', label: 'Offers and deals' },
  { href: '/shop/orders', label: 'My orders' },
]

export function Shop() {
  const path = useLocation().pathname.replace(/\/$/, '')
  const { email } = useUser()
  const { basket, set, clear } = useBasket(`rotbusters:basket:${email}`)
  const catalogue = useQuery(shopQueries.catalogue)
  const props = { items: catalogue.data, basket, set }
  const count = summary(catalogue.data ?? [], basket).lines.reduce((sum, line) => sum + line.count, 0)
  const category = /^\/shop\/category\/([a-z]+)$/.exec(path)?.[1]

  let page: ReactNode = <Navigate to="/shop" replace />
  if (path === '/shop') page = <ShopHome {...props} />
  else if (path === '/shop/deals') page = <Deals {...props} />
  else if (path === '/shop/basket') page = <BasketPage {...props} clear={clear} />
  else if (path === '/shop/orders') page = <MyOrders />
  else if (category) page = <Category key={category} id={category} {...props} />

  return (
    <Shell
      home="/shop" pages={PAGES} current={path}
      extra={
        <RouterLink className="basket-link" href="/shop/basket" aria-label={`Basket, ${count} ${count === 1 ? 'item' : 'items'}`}>
          <ShoppingBasket size={20} aria-hidden /> <span>Basket</span> {count > 0 && <b>{count}</b>}
        </RouterLink>
      }
    >
      {catalogue.error && <div className="notice"><LoadError what="the shop" error={catalogue.error} /></div>}
      {page}
    </Shell>
  )
}
