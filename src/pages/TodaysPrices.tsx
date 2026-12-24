import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import { api, type Label, type Proposal } from '../api'
import { agentName, average, cut, heldNote, percent, rupees, timeLeft } from '../format'
import { LoadError, Page, Stats } from '../Page'
import { queries } from '../queries'
import { useUser } from '../user'


function Price({ value, note }: { value: number; note?: string }) {
  return (
    <VStack>
      <Text weight="semibold" hasTabularNumbers>
        {rupees(value)}
      </Text>
      {note && (
        <Text type="supporting" color="secondary">
          {note}
        </Text>
      )}
    </VStack>
  )
}

/** Inventory knows the product names, the units and the hours left. */
const useBatches = () => useQuery(queries.batches)
const useBatch = (id: string) => useBatches().data?.find((batch) => batch.batch_id === id)

function Item({ row, when }: { row: Proposal; when?: string }) {
  const batch = useBatch(row.batch_id)
  const detail = when ?? (batch ? `${batch.units} units, ${timeLeft(batch.hours_to_expiry)}` : row.batch_id)
  return (
    <VStack>
      <Text weight="semibold">{batch?.name ?? row.sku}</Text>
      <Text type="supporting" color="secondary">
        {detail}
      </Text>
    </VStack>
  )
}

type ReasonProps = {
  text: string
  note?: string | null
  lessonIds: string[]
  items: string[]
  bundlePrice: number | null
}

function Reason({ text, note, lessonIds, items, bundlePrice }: ReasonProps) {
  const batches = useBatches().data
  const productName = (sku: string) => batches?.find((batch) => batch.sku === sku)?.name ?? sku
  return (
    <VStack gap={1}>
      <Text>{text}</Text>
      {note && <Text weight="semibold">{note}</Text>}
      {items.length > 0 && (
        <Text type="supporting" color="secondary">
          Kit: {items.map(productName).join(' + ')}
          {bundlePrice !== null && ` for ${rupees(bundlePrice)}`}
        </Text>
      )}
      {lessonIds.length > 0 && (
        <HStack gap={1} wrap="wrap" vAlign="center">
          <Text type="supporting" color="secondary">
            Based on
          </Text>
          {lessonIds.map((id, i) => (
            <Token
              key={id}
              label={lessonIds.length > 1 ? `Lesson ${i + 1}` : 'A past lesson'}
              size="sm"
              color="green"
              href={`/lessons?show=${encodeURIComponent(id)}`}
            />
          ))}
        </HStack>
      )}
    </VStack>
  )
}

function Approval({ proposal }: { proposal: Proposal }) {
  const [price, setPrice] = useState(proposal.price ?? proposal.current_price)
  const [isUnreadable, setIsUnreadable] = useState(false)
  const showToast = useToast()
  const queryClient = useQueryClient()
  const user = useUser()
  const isOverride = price !== proposal.price
  const isBelowFloor = price < proposal.floor_price

  const approve = useMutation({
    mutationFn: () => api.approve(proposal.proposal_id, isOverride ? price : undefined),
    onSuccess: () => {
      showToast({ body: `${proposal.sku} approved at ${rupees(price)}` })
      queryClient.setQueryData<Proposal[]>(['proposals'], (rows) =>
        rows?.filter((row) => row.proposal_id !== proposal.proposal_id),
      )
      return queryClient.invalidateQueries()
    },
    onError: (error) =>
      showToast({ type: 'error', body: `${proposal.sku} was not approved. ${error.message}` }),
  })

  if (user.role !== 'manager') return <Text color="secondary">Waiting for a manager</Text>
  return (
    <HStack gap={2} vAlign="start">
      <NumberInput
        label={`Price for ${proposal.sku}`}
        isLabelHidden
        value={price}
        onChange={setPrice}
        onEntryErrorChange={(error) => setIsUnreadable(error !== null)}
        min={1}
        max={proposal.current_price}
        isWheelEnabled={false}
        formatValue={rupees}
        width={110}
        isDisabled={approve.isPending}
        status={
          isBelowFloor
            ? { type: 'warning', message: `Below the ${rupees(proposal.floor_price)} floor` }
            : undefined
        }
      />
      <Button
        label={isOverride ? 'Override' : 'Approve'}
        variant="primary"
        width={96}
        isLoading={approve.isPending}
        isDisabled={isUnreadable}
        onClick={() => approve.mutate()}
      />
    </HStack>
  )
}

function ProposedPrice({ row }: { row: Proposal }) {
  const price = row.price ?? row.current_price
  return <Price value={price} note={cut(row.list_price, price)} />
}

const isPrivate = (row: Proposal) => row.action === 'offer' || row.action === 'b2b_deal'
const PRIVATE_NOTE = 'A private price: the shelf label stays as it is.'

const agentColumn = {
  key: 'agent',
  header: 'Agent',
  width: pixel(110),
  renderCell: (row: Proposal) => agentName(row.agent),
}

const pendingColumns = [
  {
    key: 'sku',
    header: 'Item',
    width: proportional(1),
    renderCell: (row: Proposal) => <Item row={row} />,
  },
  {
    key: 'current_price',
    header: 'Now',
    width: pixel(80),
    renderCell: (row: Proposal) => <Price value={row.current_price} />,
  },
  {
    key: 'price',
    header: 'Proposed',
    width: pixel(125),
    renderCell: (row: Proposal) => (
      <Price
        value={row.price ?? row.current_price}
        note={`${cut(row.list_price, row.price ?? row.current_price)}, ${agentName(row.agent)}`}
      />
    ),
  },
  {
    key: 'rationale',
    header: 'Why',
    width: proportional(2),
    renderCell: (row: Proposal) => (
      <Reason
        text={row.rationale}
        note={isPrivate(row) ? PRIVATE_NOTE : heldNote(row.rationale, row.price ?? row.current_price)}
        lessonIds={row.lesson_ids}
        items={row.items}
        bundlePrice={row.bundle_price}
      />
    ),
  },
  {
    key: 'action',
    header: 'Your price',
    width: pixel(250),
    renderCell: (row: Proposal) => <Approval key={row.proposal_id} proposal={row} />,
  },
]

const autoColumns = [
  {
    key: 'sku',
    header: 'Item',
    width: proportional(1),
    renderCell: (row: Proposal) => (
      <Item row={row} when={`Day ${row.sim_day}, ${row.sim_hour}:00`} />
    ),
  },
  {
    key: 'price',
    header: 'Decision',
    width: pixel(190),
    renderCell: (row: Proposal) => <ProposedPrice row={row} />,
  },
  agentColumn,
  ...pendingColumns.filter(({ key }) => key === 'rationale'),
]

const newestFirst = (rows: Proposal[]) =>
  [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at))

function BatchName({ id }: { id: string }) {
  const batch = useBatch(id)
  return (
    <VStack>
      <Text weight="semibold">{batch?.name ?? id}</Text>
      {batch && (
        <Text type="supporting" color="secondary">
          {id}
        </Text>
      )}
    </VStack>
  )
}

const labelColumns = [
  {
    key: 'batch_id',
    header: 'Batch',
    width: proportional(1),
    renderCell: (row: Label) => <BatchName id={row.batch_id} />,
  },
  {
    key: 'price',
    header: 'On the shelf',
    width: pixel(140),
    renderCell: (row: Label) => <Price value={row.price} />,
  },
]

export function TodaysPrices() {
  const proposals = useQuery(queries.proposals)
  const automatic = useQuery(queries.automatic)
  const labels = useQuery(queries.labels)

  const latestDay = Math.max(0, ...(automatic.data ?? []).map((row) => row.sim_day))
  const latest = (automatic.data ?? []).filter((row) => row.sim_day === latestDay)
  const meanCut = average(latest.filter((row) => !isPrivate(row)).map((row) => 1 - (row.price ?? row.current_price) / row.list_price))

  return (
    <Page
      title="Today's prices"
      intro="Approve a proposed price or type your own. Discounts are from the original price, and the shelf label changes straight away."
    >
      <Stats
        items={[
          { label: 'Waiting for you', value: proposals.data?.length, isHighlight: !!proposals.data?.length },
          {
            label: latestDay ? `Decided automatically, day ${latestDay}` : 'Decided automatically',
            value: automatic.data && latest.length,
          },
          {
            label: 'Average automatic cut',
            value: automatic.data && (meanCut === null ? '–' : percent(meanCut)),
          },
          { label: 'Labels on the shelf', value: labels.data?.length },
        ]}
      />

      <Card padding={5}>
        <VStack gap={3}>
          <Heading level={2}>Waiting for you</Heading>
          <LoadError what="proposals" error={proposals.error} />
          {proposals.data ? (
            <Table
              data={proposals.data}
              columns={pendingColumns}
              idKey="proposal_id"
              verticalAlign="top"
              emptyState={
                <EmptyState
                  isCompact
                  title="Nothing to approve"
                  description="New proposals appear here when a batch is at risk of expiring."
                />
              }
            />
          ) : (
            proposals.isPending && <Skeleton height={160} />
          )}
        </VStack>
      </Card>

      <Card padding={5}>
        <VStack gap={3}>
          <Heading level={2}>Decided automatically</Heading>
          <LoadError what="automatic decisions" error={automatic.error} />
          {automatic.data ? (
            <Table
              data={newestFirst(automatic.data).slice(0, 10)}
              columns={autoColumns}
              idKey="proposal_id"
              verticalAlign="top"
              emptyState={
                <EmptyState
                  isCompact
                  title="No automatic decisions yet"
                  description="Small, confident price cuts are applied without asking you."
                />
              }
            />
          ) : (
            automatic.isPending && <Skeleton height={120} />
          )}
        </VStack>
      </Card>

      <Card padding={5} maxWidth={560}>
        <VStack gap={3}>
          <Heading level={2}>Shelf labels</Heading>
          <LoadError what="shelf labels" error={labels.error} />
          {labels.data ? (
            <Table data={labels.data} columns={labelColumns} idKey="batch_id" density="compact" />
          ) : (
            labels.isPending && <Skeleton height={120} />
          )}
        </VStack>
      </Card>
    </Page>
  )
}
