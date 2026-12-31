import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { HStack } from '@astryxdesign/core/HStack'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import type { Proposal } from '../api'
import { compare } from '../curve'
import { agentName, rupees, timeLeft } from '../format'
import { LoadError } from '../Page'
import { queries } from '../queries'

import { EMPTY_NOTE, RECORDED } from './demoData'

function Empty() {
  return (
    <Text color="secondary" type="supporting">
      {EMPTY_NOTE}
    </Text>
  )
}

function Loading() {
  return <Skeleton height={64} />
}

function Recorded({ children }: { children: ReactNode }) {
  return (
    <div className="demo-recorded">
      <Text type="supporting" color="secondary">{children}</Text>
    </div>
  )
}

export function StartOfDay() {
  const batches = useQuery(queries.batches)
  const labels = useQuery(queries.labels)
  if (batches.error) return <LoadError what="batches" error={batches.error} />
  if (!batches.data || !labels.data) return <Loading />
  const active = batches.data.filter((batch) => batch.status === 'active')
  if (active.length === 0) return <Empty />
  const units = active.reduce((sum, batch) => sum + batch.units, 0)
  return (
    <dl className="demo-figures">
      <div><dt>Batches on sale</dt><dd>{active.length}</dd></div>
      <div><dt>Units on the shelves</dt><dd>{units}</dd></div>
      <div><dt>Shelf labels</dt><dd>{labels.data.length}</dd></div>
    </dl>
  )
}

export function AtRisk() {
  const batches = useQuery(queries.batches)
  if (batches.error) return <LoadError what="batches" error={batches.error} />
  if (!batches.data) return <Loading />
  const soonest = batches.data
    .filter((batch) => batch.status === 'active')
    .sort((a, b) => a.hours_to_expiry - b.hours_to_expiry)
    .slice(0, 3)
  if (soonest.length === 0) return <Empty />
  return (
    <VStack gap={2}>
      <Text type="supporting" color="secondary">Live from inventory: the active batches closest to expiry.</Text>
      <ul className="demo-list">
        {soonest.map((batch) => (
          <li key={batch.batch_id}>
            <strong>{batch.name}</strong> ({batch.batch_id}): {batch.units} units, {timeLeft(batch.hours_to_expiry)}
          </li>
        ))}
      </ul>
    </VStack>
  )
}

function ProposalList({ rows }: { rows: Proposal[] }) {
  return (
    <ul className="demo-list">
      {rows.map((row) => (
        <li key={row.proposal_id}>
          <strong>{agentName(row.agent)}</strong> on {row.batch_id}, day {row.sim_day}:{' '}
          {row.price === null ? row.action.replaceAll('_', ' ') : `${rupees(row.current_price)} → ${rupees(row.price)}`}
          {row.lesson_ids.length > 0 && ` (cites ${row.lesson_ids.length} lesson${row.lesson_ids.length > 1 ? 's' : ''})`}
        </li>
      ))}
    </ul>
  )
}

function useAllProposals() {
  const pending = useQuery(queries.proposals)
  const automatic = useQuery(queries.automatic)
  const managed = useQuery(queries.managed)
  const error = pending.error ?? automatic.error ?? managed.error
  const rows = pending.data && automatic.data && managed.data && {
    pending: pending.data,
    automatic: automatic.data,
    managed: managed.data,
    all: [...pending.data, ...automatic.data, ...managed.data],
  }
  return { rows, error }
}

const latestFirst = (a: Proposal, b: Proposal) => b.sim_day - a.sim_day || b.sim_hour - a.sim_hour

export function Proposals() {
  const { rows, error } = useAllProposals()
  if (error) return <LoadError what="proposals" error={error} />
  if (!rows) return <Loading />
  if (rows.all.length === 0) return <Empty />
  return (
    <VStack gap={2}>
      <Text type="supporting" color="secondary">Live: the latest proposals from the agents.</Text>
      <ProposalList rows={[...rows.all].sort(latestFirst).slice(0, 4)} />
    </VStack>
  )
}

export function Guardrails() {
  const { rows, error } = useAllProposals()
  if (error) return <LoadError what="proposals" error={error} />
  if (!rows) return <Loading />
  if (rows.all.length === 0) return <Empty />
  return (
    <dl className="demo-figures">
      <div><dt>Approved automatically</dt><dd>{rows.automatic.length}</dd></div>
      <div><dt>Sent to a manager, waiting</dt><dd>{rows.pending.length}</dd></div>
      <div><dt>Settled by a manager</dt><dd>{rows.managed.length}</dd></div>
    </dl>
  )
}

export function Approval() {
  const labels = useQuery(queries.labels)
  const batches = useQuery(queries.batches)
  const { from, to, batch } = RECORDED.checkpoint
  const label = labels.data?.find((row) => row.batch_id === batch)
  const listPrice = batches.data?.find((row) => row.batch_id === batch)?.list_price
  return (
    <VStack gap={2}>
      <LoadError what="shelf labels" error={labels.error} />
      {labels.isPending ? (
        <Loading />
      ) : label ? (
        <Text>
          Live: {batch} shelf label is <strong>{rupees(label.price)}</strong>
          {listPrice !== undefined && ` (list price ${rupees(listPrice)})`}.
        </Text>
      ) : labels.data?.length ? (
        <Text>
          {batch} is not on today&apos;s shelf (it sells on day 1). Run day 1 live to watch its label change: see
          the Demo section of the dsd-platform README.
        </Text>
      ) : (
        <Empty />
      )}
      <Recorded>
        Recorded in our end-to-end verification: approving the proposal moved {batch}&apos;s shelf label from{' '}
        {rupees(from)} to {rupees(to)}.
      </Recorded>
    </VStack>
  )
}

export function Revocation() {
  const offers = useQuery(queries.offers)
  if (offers.error) return <LoadError what="offers" error={offers.error} />
  if (!offers.data) return <Loading />
  if (offers.data.length === 0) return <Empty />
  const revoked = offers.data.filter((offer) => offer.status === 'revoked')
  const open = offers.data.filter((offer) => offer.status === 'open')
  return (
    <VStack gap={2}>
      <dl className="demo-figures">
        <div><dt>Offers withdrawn after a sell-out</dt><dd>{revoked.length}</dd></div>
        <div><dt>Offers still open</dt><dd>{open.length}</dd></div>
      </dl>
      {revoked.length > 0 && (
        <ul className="demo-list">
          {revoked.slice(0, 3).map((offer) => (
            <li key={offer.proposal_id}>
              {offer.batch_id}: {offer.kind === 'b2b_deal' ? 'café deal' : 'loyalty offer'} at {rupees(offer.price)}, day{' '}
              {offer.sim_day}
            </li>
          ))}
        </ul>
      )}
    </VStack>
  )
}

export function NightlyLessons() {
  const lessons = useQuery(queries.lessons)
  if (lessons.error) return <LoadError what="lessons" error={lessons.error} />
  if (!lessons.data) return <Loading />
  if (lessons.data.length === 0) return <Empty />
  const count = (status: string) => lessons.data.filter((lesson) => lesson.status === status).length
  const pinned = lessons.data.find((lesson) => lesson.status === 'pinned')
  return (
    <VStack gap={2}>
      <dl className="demo-figures">
        <div><dt>Pinned</dt><dd>{count('pinned')}</dd></div>
        <div><dt>Active</dt><dd>{count('active')}</dd></div>
        <div><dt>Candidates</dt><dd>{count('candidate')}</dd></div>
      </dl>
      {pinned && <Text>Pinned lesson: “{pinned.advice}”</Text>}
    </VStack>
  )
}

export function DayTwo() {
  const { rows, error } = useAllProposals()
  if (error) return <LoadError what="proposals" error={error} />
  if (!rows) return <Loading />
  const citing = rows.all.filter((row) => row.lesson_ids.length > 0).sort(latestFirst)
  if (citing.length === 0) return <Empty />
  return (
    <VStack gap={2}>
      <Text type="supporting" color="secondary">
        Live: {citing.length} proposal{citing.length > 1 ? 's cite' : ' cites'} a lesson. The latest:
      </Text>
      <ProposalList rows={citing.slice(0, 3)} />
      <HStack gap={1} wrap="wrap">
        {[...new Set(citing.slice(0, 3).flatMap((row) => row.lesson_ids))].map((id, i) => (
          <Token key={id} label={`Lesson ${i + 1}`} size="sm" color="green" href={`/lessons?show=${encodeURIComponent(id)}`} />
        ))}
      </HStack>
    </VStack>
  )
}

export function Curve() {
  const curve = useQuery(queries.curve)
  const { seed, days, off, on } = RECORDED.curve
  const late = curve.data?.filter((point) => point.sim_day >= 6 && point.sim_day <= 10) ?? []
  const live = compare(late)
  return (
    <VStack gap={2}>
      <LoadError what="the learning curve" error={curve.error} />
      {curve.isPending ? (
        <Loading />
      ) : live.days > 0 && live.on !== null && live.off !== null ? (
        <Text>
          Live from /curve, days 6–10 ({live.days} day{live.days > 1 ? 's' : ''} with both runs): average regret{' '}
          <strong>{rupees(live.off)}</strong> with learning off against <strong>{rupees(live.on)}</strong> with learning on.
        </Text>
      ) : (
        <Empty />
      )}
      <Recorded>
        Recorded seed-{seed} 10-day demo run, days {days}: average regret {rupees(off)} with learning off against{' '}
        {rupees(on)} with learning on. Every figure comes from a simulated store.
      </Recorded>
    </VStack>
  )
}
