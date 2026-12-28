import { useQuery } from '@tanstack/react-query'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { useBatches } from '../batches'
import { isPrivate, lastDay, onSale, productDays } from '../day'
import { average, percent } from '../format'
import { LoadError, Page } from '../Page'
import { PictureNote } from '../PictureNote'
import { queries } from '../queries'
import { ApprovalCard } from './today/ApprovalCard'
import { DayChart } from './today/DayChart'
import { PriceShelf } from './today/PriceShelf'
import './today/today.css'

export function TodaysPrices() {
  const proposals = useQuery(queries.proposals)
  const automatic = useQuery(queries.automatic)
  const managed = useQuery(queries.managed)
  const labels = useQuery(queries.labels)
  const batches = useBatches()

  const decided = automatic.data && managed.data && [...automatic.data, ...managed.data]
  const day = lastDay(decided ?? [])
  const days = decided && productDays(decided, day)
  const shelf = labels.data && batches.data && onSale(labels.data, batches.data)
  const automaticToday = automatic.data?.filter((row) => row.sim_day === day && !isPrivate(row))
  const meanCut = automaticToday && average(automaticToday.map((row) => 1 - (row.price ?? row.current_price) / row.list_price))

  return (
    <Page
      title="Today's prices"
      intro="Say yes to a new price or type your own. The shelf label changes straight away."
      photo="grocer"
      stats={[
        { label: 'Waiting for you', value: proposals.data?.length, isHighlight: !!proposals.data?.length },
        { label: 'Decided automatically', value: automaticToday?.length },
        { label: 'Average automatic cut', value: automaticToday && (meanCut == null ? '–' : percent(meanCut)) },
        { label: 'Products on sale', value: shelf?.length },
      ]}
    >
      <VStack gap={4} as="section">
        <Heading level={2}>Waiting for you</Heading>
        <LoadError what="proposals" error={proposals.error} />
        {proposals.data ? (
          proposals.data.length > 0 ? (
            <ul className="approvals">
              {proposals.data.map((row) => <ApprovalCard key={row.proposal_id} row={row} />)}
            </ul>
          ) : (
            <PictureNote
              skus={['BREAD', 'MILK', 'BERRIES']}
              title="All clear"
              text="Nothing needs your approval. A cut that needs a manager will show up here."
            />
          )
        ) : (
          proposals.isPending && <Skeleton height={480} />
        )}
      </VStack>

      {/* The rest waits for the approvals above it, so nothing moves under a finger. */}
      {!proposals.isPending && (
        <>
          <Card padding={5}>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2}>{day ? `Day ${day}, hour by hour` : 'Hour by hour'}</Heading>
                <Text color="secondary">Choose a tag or a dot to see why.</Text>
              </VStack>
              <LoadError what="the day's decisions" error={automatic.error ?? managed.error} />
              {days ? (
                days.length > 0 ? (
                  <DayChart days={days} />
                ) : (
                  <EmptyState
                    isCompact
                    title="No decisions yet"
                    description="Each price check and cut appears here as the day goes on."
                  />
                )
              ) : (
                (automatic.isPending || managed.isPending) && <Skeleton height={320} />
              )}
            </VStack>
          </Card>

          <VStack gap={4} as="section">
            <VStack gap={1}>
              <Heading level={2}>On the shelf now</Heading>
              <Text color="secondary">What shoppers see. Sold-out and expired items are left out.</Text>
            </VStack>
            <LoadError what="the shelf" error={labels.error ?? batches.error} />
            {shelf ? <PriceShelf items={shelf} /> : (labels.isPending || batches.isPending) && <Skeleton height={320} />}
          </VStack>
        </>
      )}
    </Page>
  )
}
