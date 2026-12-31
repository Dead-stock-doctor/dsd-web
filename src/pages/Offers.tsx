import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { Offer } from '../api'
import { useBatch } from '../batches'
import { lastDay } from '../day'
import { isReduced, offerStatus, offerText, rupees, wholeRupees } from '../format'
import { LoadError, Page } from '../Page'
import { PictureNote } from '../PictureNote'
import { FoodTile } from '../products/FoodTile'
import { ProductArt } from '../products/ProductArt'
import { queries } from '../queries'
import './offers.css'

type OfferProps = { row: Offer; today: number }

function Result({ row, today }: OfferProps) {
  return (
    <HStack gap={3} vAlign="center" wrap="wrap">
      <Badge {...offerStatus(row, today)} />
      <Text type="supporting" color="secondary" hasTabularNumbers>
        {row.units_sold > 0 ? `${row.units_sold} sold for ${rupees(row.revenue)}` : 'None sold'}
      </Text>
      <Text type="supporting" color="secondary">Day {row.sim_day}, {row.sim_hour}:00</Text>
    </HStack>
  )
}

/** A loyalty offer as a tear-off coupon. */
function Coupon({ row, today }: OfferProps) {
  const batch = useBatch(row.batch_id)
  const { audience, text } = offerText(row.rationale)
  return (
    <li className="coupon" data-over={offerStatus(row, today).label !== 'Open'}>
      <div className="coupon-stub">
        <ProductArt sku={batch?.sku ?? ''} size={84} />
        <strong>{rupees(row.price)}</strong>
        {batch && isReduced(batch.list_price, row.price) && <s>{rupees(batch.list_price)}</s>}
      </div>
      <VStack gap={2}>
        {audience && <Text type="supporting" color="secondary">For {audience}</Text>}
        <Heading level={3}>{batch?.name ?? row.batch_id}</Heading>
        <Text>{text}</Text>
        <Result row={row} today={today} />
      </VStack>
    </li>
  )
}

/** A bulk deal as the short exchange it was: what we offered, then what the café said. */
function Deal({ row, today }: OfferProps) {
  const batch = useBatch(row.batch_id)
  return (
    <li className="deal">
      <HStack gap={3} vAlign="center">
        <FoodTile sku={batch?.sku ?? ''} size={52} />
        <VStack>
          <Heading level={3}>{batch?.name ?? row.batch_id}</Heading>
          <Text color="secondary" hasTabularNumbers>{rupees(row.price)} each</Text>
        </VStack>
      </HStack>
      <p className="bubble" data-from="us"><small>We offered</small>{offerText(row.rationale).text}</p>
      {/* A café wrote this. It is shown as plain text and nothing acts on it. */}
      {row.reply && <p className="bubble" data-from="cafe"><small>The café said</small>{row.reply}</p>}
      <Result row={row} today={today} />
    </li>
  )
}

type SectionProps = { title: string; children: ReactNode; aside?: ReactNode }

const Section = ({ title, children, aside }: SectionProps) => (
  <VStack gap={4} as="section">
    <HStack gap={3} vAlign="center" wrap="wrap">
      <Heading level={2}>{title}</Heading>
      {aside}
    </HStack>
    {children}
  </VStack>
)

/** Says plainly whether café replies were screened, so the demo never implies a check that did not run. */
function ShieldsStatus() {
  const shields = useQuery(queries.promptShields)
  if (shields.data === undefined) return null
  const on = shields.data === 'on'
  const label = on ? 'Prompt Shields: on'
    : shields.data === 'off' ? 'Prompt Shields: off in this demo build (no key)'
      : 'Prompt Shields: unknown (B2B agent not running)'
  return (
    <span title={on
      ? 'Café replies are checked by Azure AI Content Safety Prompt Shields before an agent reads them.'
      : 'Café replies are not screened by Prompt Shields (no AZURE_CONTENT_SAFETY_KEY). They are still treated as data only.'}>
      <Badge variant={on ? 'success' : 'warning'} label={label} />
    </span>
  )
}

/** The newest are first; older ones stay in the database. */
const SHOWN = 20

export function Offers() {
  const offers = useQuery(queries.offers)
  // Automatic decisions are made all day, so the newest one tells which day it is.
  const automatic = useQuery(queries.automatic)
  const rows = offers.data
  const today = lastDay([...(rows ?? []), ...(automatic.data ?? [])])
  const total = (pick: (row: Offer) => number) => rows?.reduce((sum, row) => sum + pick(row), 0)
  const open = rows?.filter((row) => row.status === 'open' && row.sim_day === today).length
  const ofKind = (kind: Offer['kind']) => (rows ?? []).filter((row) => row.kind === kind).slice(0, SHOWN)
  const [loyalty, cafes] = [ofKind('offer'), ofKind('b2b_deal')]
  const revenue = total((row) => row.revenue)

  return (
    <Page
      title="Offers and deals"
      intro="Private prices for loyalty members and partner cafés. They go out beside the shelf price and never change it."
      photo="team"
      stats={[
        { label: 'Open now', value: open },
        { label: 'Units sold', value: total((row) => row.units_sold) },
        { label: 'Earned', value: revenue === undefined ? undefined : wholeRupees(revenue) },
        { label: 'Declined by cafés', value: rows?.filter((row) => row.status === 'declined').length },
      ]}
    >
      <LoadError what="offers and deals" error={offers.error} />
      {rows ? (
        <>
          <Section title="Loyalty offers">
            {loyalty.length > 0 ? (
              <ul className="coupons">
                {loyalty.map((row) => <Coupon key={row.proposal_id} row={row} today={today} />)}
              </ul>
            ) : (
              <PictureNote
                skus={['CAKE', 'BERRIES', 'CHEESE']}
                title="No offers sent yet"
                text="An offer to loyalty members appears here when it can beat the shelf price."
              />
            )}
          </Section>
          <Section title="Café deals" aside={<ShieldsStatus />}>
            {cafes.length > 0 ? (
              <ul className="deals">
                {cafes.map((row) => <Deal key={row.proposal_id} row={row} today={today} />)}
              </ul>
            ) : (
              <PictureNote
                skus={['MILK', 'BUN', 'EGGS']}
                title="No café deals yet"
                text="A bulk deal for a partner café appears here, with the café's answer."
              />
            )}
          </Section>
        </>
      ) : (
        offers.isPending && <Skeleton height={240} />
      )}
    </Page>
  )
}
