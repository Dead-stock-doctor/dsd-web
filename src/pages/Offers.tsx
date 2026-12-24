import { useQuery } from '@tanstack/react-query'
import { Badge } from '@astryxdesign/core/Badge'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { Offer } from '../api'
import { offerStatus, offerText, rupees } from '../format'
import { LoadError, Page, Stats } from '../Page'
import { queries } from '../queries'

function Item({ row }: { row: Offer }) {
  const batch = useQuery(queries.batches).data?.find(({ batch_id }) => batch_id === row.batch_id)
  return (
    <VStack>
      <Text weight="semibold">{batch?.name ?? row.batch_id}</Text>
      <Text type="supporting" color="secondary">
        Day {row.sim_day}, {row.sim_hour}:00
      </Text>
    </VStack>
  )
}

function Terms({ row }: { row: Offer }) {
  const { audience, text } = offerText(row.rationale)
  return (
    <VStack gap={1}>
      {audience && <Text weight="semibold">For {audience}</Text>}
      <Text>{text}</Text>
      {/* A café wrote this. It is shown as plain text and nothing acts on it. */}
      {row.reply && (
        <Text type="supporting" color="secondary">
          Café's answer: “{row.reply}”
        </Text>
      )}
    </VStack>
  )
}

const columns = (today: number) => [
  { key: 'batch_id', header: 'Item', width: proportional(1), renderCell: (row: Offer) => <Item row={row} /> },
  {
    key: 'price',
    header: 'Price',
    width: pixel(90),
    renderCell: (row: Offer) => (
      <Text weight="semibold" hasTabularNumbers>
        {rupees(row.price)}
      </Text>
    ),
  },
  { key: 'rationale', header: 'Offer', width: proportional(2), renderCell: (row: Offer) => <Terms row={row} /> },
  {
    key: 'status',
    header: 'Status',
    width: pixel(120),
    renderCell: (row: Offer) => <Badge {...offerStatus(row, today)} />,
  },
  {
    key: 'units_sold',
    header: 'Sold',
    width: pixel(120),
    renderCell: (row: Offer) => (
      <VStack>
        <Text hasTabularNumbers>{row.units_sold} units</Text>
        {row.units_sold > 0 && (
          <Text type="supporting" color="secondary" hasTabularNumbers>
            {rupees(row.revenue)}
          </Text>
        )}
      </VStack>
    ),
  },
]

type SectionProps = { title: string; empty: string; rows: Offer[]; today: number }

function Section({ title, empty, rows, today }: SectionProps) {
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <Heading level={2}>{title}</Heading>
        <Table
          data={rows.slice(0, 20)}
          columns={columns(today)}
          idKey="proposal_id"
          verticalAlign="top"
          emptyState={<EmptyState isCompact title="Nothing sent yet" description={empty} />}
        />
      </VStack>
    </Card>
  )
}

export function Offers() {
  const offers = useQuery(queries.offers)
  // Automatic decisions are made all day, so the newest one tells which day it is.
  const automatic = useQuery(queries.automatic)
  const rows = offers.data
  const today = Math.max(0, ...[...(rows ?? []), ...(automatic.data ?? [])].map((row) => row.sim_day))
  const total = (pick: (row: Offer) => number) => rows?.reduce((sum, row) => sum + pick(row), 0)
  const revenue = total((row) => row.revenue)

  return (
    <Page
      title="Offers and deals"
      intro="Private prices for loyalty members and partner cafés. They go out beside the shelf price and never change it."
    >
      <Stats
        items={[
          { label: 'Open now', value: rows?.filter((row) => row.status === 'open' && row.sim_day === today).length },
          { label: 'Units sold', value: total((row) => row.units_sold) },
          { label: 'Earned', value: revenue === undefined ? undefined : rupees(revenue) },
          { label: 'Declined by cafés', value: rows?.filter((row) => row.status === 'declined').length },
        ]}
      />
      <LoadError what="offers and deals" error={offers.error} />
      {rows ? (
        <>
          <Section
            title="Loyalty offers"
            empty="An offer to loyalty members appears here when it can beat the shelf price."
            rows={rows.filter((row) => row.kind === 'offer')}
            today={today}
          />
          <Section
            title="Café deals"
            empty="A bulk deal for a partner café appears here, with the café's answer."
            rows={rows.filter((row) => row.kind === 'b2b_deal')}
            today={today}
          />
        </>
      ) : (
        offers.isPending && <Skeleton height={240} />
      )}
    </Page>
  )
}
