import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleCheck, CircleX, FileText, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { useToast } from '@astryxdesign/core/Toast'
import { VStack } from '@astryxdesign/core/VStack'
import { percent, rupees } from '../format'
import { LoadError, Page } from '../Page'
import { PictureNote } from '../PictureNote'
import { documentUrl, shopApi, shopQueries, type AgentDeal, type BusinessReview, type Check, type Slot } from '../shop/api'
import { closing, opening, OUTCOME, takeRate } from '../shop/catalogue'
import './businesses.css'

const ADVICE = {
  approve: { label: 'Agent: looks right', variant: 'green' },
  check: { label: 'Agent: look closer', variant: 'yellow' },
  reject: { label: 'Agent: do not approve', variant: 'red' },
} as const
const MARK = { ok: CircleCheck, warn: TriangleAlert, fail: CircleX }
const SAYS: Record<Check['status'], string> = { ok: 'Passed', warn: 'Look at this', fail: 'Failed' }
const DOCUMENT = { identity: 'Identity document', registration: 'Registration document' }

function Decision({ business }: { business: BusinessReview }) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const [isRefusing, setIsRefusing] = useState(false)
  const [note, setNote] = useState('')
  const decide = useMutation({
    mutationFn: (approve: boolean) => shopApi.decide(business.id, approve, approve ? '' : note),
    onSuccess: ({ status }) => showToast({ body: `${business.name} was ${status}` }),
    onError: (error) => showToast({ type: 'error', body: error.message }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: shopQueries.businesses.queryKey }),
  })
  if (!isRefusing) {
    return (
      <HStack gap={3} wrap="wrap">
        <Button label="Approve" variant="primary" size="lg" isLoading={decide.isPending} onClick={() => decide.mutate(true)} />
        <Button label="Do not approve" size="lg" isDisabled={decide.isPending} onClick={() => setIsRefusing(true)} />
      </HStack>
    )
  }
  return (
    <VStack gap={3}>
      <TextArea
        label="What should they correct?" description="The business sees this and can send its papers again."
        value={note} onChange={setNote} maxLength={300} rows={2} width="100%" hasAutoFocus
      />
      <HStack gap={3} wrap="wrap">
        <Button
          label="Send back" variant="destructive" size="lg" isDisabled={!note.trim()} isLoading={decide.isPending}
          onClick={() => decide.mutate(false)}
        />
        <Button label="Cancel" size="lg" isDisabled={decide.isPending} onClick={() => setIsRefusing(false)} />
      </HStack>
    </VStack>
  )
}

function Review({ business }: { business: BusinessReview }) {
  return (
    <li className="review">
      <VStack gap={4}>
        <VStack gap={2}>
          <HStack gap={3} vAlign="center" wrap="wrap">
            <Heading level={3}>{business.name}</Heading>
            <Badge {...ADVICE[business.recommendation]} />
          </HStack>
          <Text color="secondary">{business.type_label}</Text>
        </VStack>
        <dl>
          <dt>Contact</dt><dd>{business.contact}, {business.phone}</dd>
          <dt>Email</dt><dd>{business.email}</dd>
          <dt>Identity</dt><dd>{business.id_label}</dd>
          <dt>Registration</dt><dd>{business.proof_label}</dd>
        </dl>
        <HStack gap={3} wrap="wrap">
          {business.documents.map(({ id, kind }) => (
            <a key={id} className="document" href={documentUrl(id)} target="_blank" rel="noreferrer">
              <FileText size={18} aria-hidden /> {DOCUMENT[kind]}
            </a>
          ))}
        </HStack>
        <Decision business={business} />
      </VStack>
      <VStack gap={4}>
        <Heading level={4}>What the KYC agent found</Heading>
        <Text>{business.summary}</Text>
        <ul className="checks">
          {business.checks.map(({ label, status, detail }) => {
            const Mark = MARK[status]
            return (
              <li key={label} data-status={status}>
                <Mark size={20} aria-label={SAYS[status]} />
                <span><Text weight="semibold">{label}</Text><Text type="supporting" color="secondary">{detail}</Text></span>
              </li>
            )
          })}
        </ul>
      </VStack>
    </li>
  )
}

/** The two daily windows, and a way to open one for a demonstration. */
function Windows() {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const open = useQuery(shopQueries.window)
  const change = useMutation({
    mutationFn: (slot: Slot | null) => shopApi.openWindow(slot),
    onSuccess: (now) => queryClient.setQueryData(shopQueries.window.queryKey, now),
    onError: (error) => showToast({ type: 'error', body: error.message }),
  })
  const now = open.data
  return (
    <section className="windows">
      <div>
        <Heading level={2}>
          {!now ? 'Ordering window' : now.slot ? `The ${now.slot} window is open` : 'Ordering is closed'}
        </Heading>
        <Text>
          {now && (now.slot
            ? `${now.is_demo ? 'You opened it by hand. ' : ''}It closes at ${closing(now.closes_at!)}.`
            : `It opens by itself from 5 to 6 am and from 10 to 11 pm. Next: ${opening(now.next_opens_at)}.`)}
        </Text>
      </div>
      <HStack gap={3} wrap="wrap">
        {now?.is_demo ? (
          <Button label="Back to the usual hours" size="lg" isLoading={change.isPending} onClick={() => change.mutate(null)} />
        ) : !now?.slot && (
          <>
            <Button label="Open morning for an hour" size="lg" isDisabled={!now || change.isPending} onClick={() => change.mutate('morning')} />
            <Button label="Open night for an hour" size="lg" isDisabled={!now || change.isPending} onClick={() => change.mutate('night')} />
          </>
        )}
      </HStack>
    </section>
  )
}

const dealColumns = [
  { key: 'created_at', header: 'When', width: pixel(110), renderCell: (row: AgentDeal) => new Date(row.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) },
  { key: 'business', header: 'Business', width: pixel(180) },
  { key: 'name', header: 'Offer', width: pixel(220), renderCell: (row: AgentDeal) => `${row.packs} × ${row.name}` },
  { key: 'price', header: 'Pack price', width: pixel(130), renderCell: (row: AgentDeal) => `${rupees(row.price)} (${percent(row.discount)} off)` },
  { key: 'outcome', header: 'What happened', width: pixel(170), renderCell: (row: AgentDeal) => <Badge {...OUTCOME[row.outcome]} /> },
  { key: 'recovered', header: 'Recovered', width: pixel(110), renderCell: (row: AgentDeal) => (row.ordered ? rupees(row.recovered) : '–') },
]

/** The B2B agent's offers and what became of them (D72): the nightly learning turns these into lessons. */
function AgentDeals() {
  const deals = useQuery(shopQueries.agentDeals)
  const summary = deals.data?.summary
  const rate = summary ? takeRate(summary) : null
  return (
    <VStack gap={4} as="section">
      <VStack gap={1}>
        <Heading level={2}>The agent's offers</Heading>
        <Text color="secondary">
          At night the B2B agent offers each approved business food close to its date. What they take, bargain over or ignore becomes a lesson for the next offers.
        </Text>
      </VStack>
      <LoadError what="the agent's offers" error={deals.error} />
      {summary ? (
        summary.offers > 0 ? (
          <>
            <dl className="deal-stats">
              <div><dt>Offers made</dt><dd>{summary.offers}</dd></div>
              <div><dt>Bought</dt><dd>{summary.taken + summary.bargained}{rate !== null && <small> ({percent(rate)})</small>}</dd></div>
              <div><dt>Ignored</dt><dd>{summary.ignored}</dd></div>
              <div><dt>Recovered</dt><dd>{rupees(summary.recovered)}</dd></div>
              <div><dt>Average discount</dt><dd>{summary.average_discount === null ? '–' : percent(summary.average_discount)}</dd></div>
            </dl>
            <Table data={deals.data!.offers} columns={dealColumns} idKey="id" density="compact" />
          </>
        ) : (
          <PictureNote skus={['BREAD', 'MILK', 'BUN']} title="No offers yet" text="Open the night window; when an approved business signs in, the agent makes its offers." />
        )
      ) : deals.isPending && <Skeleton height={200} />}
    </VStack>
  )
}

export function Businesses() {
  const businesses = useQuery(shopQueries.businesses)
  const waiting = businesses.data?.filter(({ status }) => status === 'waiting')
  const decided = businesses.data?.filter(({ status }) => status !== 'waiting')
  return (
    <Page
      title="Businesses" photo="grocer"
      intro="The KYC agent checks each business's papers and advises. You decide who may order in bulk."
      stats={[
        { label: 'Waiting for you', value: waiting?.length, isHighlight: !!waiting?.length },
        { label: 'Approved', value: decided?.filter(({ status }) => status === 'approved').length },
        { label: 'Sent back', value: decided?.filter(({ status }) => status === 'rejected').length },
      ]}
    >
      <Windows />
      <AgentDeals />
      <LoadError what="the businesses" error={businesses.error} />
      <VStack gap={4} as="section">
        <Heading level={2}>Waiting for you</Heading>
        {waiting ? (
          waiting.length > 0 ? <ul className="reviews">{waiting.map((row) => <Review key={row.id} business={row} />)}</ul> : (
            <PictureNote skus={['BUN', 'MILK', 'EGGS']} title="All clear" text="A business that registers appears here once the agent has read its papers." />
          )
        ) : businesses.isPending && <Skeleton height={320} />}
      </VStack>
      {decided && decided.length > 0 && (
        <VStack gap={4} as="section">
          <Heading level={2}>Decided</Heading>
          <ul className="decided">
            {decided.map((row) => (
              <li key={row.id}>
                <Text weight="semibold">{row.name}</Text>
                <Badge label={row.status === 'approved' ? 'Approved' : 'Sent back'} variant={row.status === 'approved' ? 'green' : 'red'} />
                <Text type="supporting" color="secondary">{row.proof_label}, by {row.decided_by}{row.note ? `: ${row.note}` : ''}</Text>
              </li>
            ))}
          </ul>
        </VStack>
      )}
    </Page>
  )
}
