import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pin } from 'lucide-react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Collapsible } from '@astryxdesign/core/Collapsible'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { VStack } from '@astryxdesign/core/VStack'
import { api, type Lesson, type LessonStatus } from '../api'
import { confidence, discount, percent, rupees, situation } from '../format'
import { LoadError, Page } from '../Page'
import { PictureNote } from '../PictureNote'
import { ProductArt } from '../products/ProductArt'
import { queries } from '../queries'
import { evidenceText, extraAdvice, pastResult, type PastResult } from '../reason'
import { useUser } from '../user'
import './lessons.css'

const STATUS = {
  pinned: { label: 'Pinned', variant: 'green' },
  active: { label: 'Active', variant: 'green' },
  candidate: { label: 'Candidate', variant: 'blue' },
  retired: { label: 'Retired', variant: 'neutral' },
} as const

/** One product stands for each kind of food. */
const PICTURE: Record<string, string> = {
  dairy: 'MILK',
  bakery: 'BREAD',
  produce: 'SALAD',
  meat: 'CHICKEN',
  pantry: 'PASTA',
}

const ORDER: LessonStatus[] = ['pinned', 'active', 'candidate', 'retired']

/** `from` is what Undo goes back to. An undo itself has none. */
type Change = { to: LessonStatus; from?: LessonStatus }

function Actions({ lesson }: { lesson: Lesson }) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const change = useMutation({
    mutationFn: ({ to }: Change) => api.setLessonStatus(lesson.lesson_id, to),
    onSuccess: (updated, { from }) => {
      showToast({
        body: `Lesson is now ${STATUS[updated.status].label.toLowerCase()}`,
        uniqueID: `lesson-${lesson.lesson_id}`, // the result of Undo takes this one's place
        autoHideDuration: 10_000,
        endContent: from && <Button label="Undo" onClick={() => change.mutate({ to: from })} />,
      })
      return queryClient.invalidateQueries({ queryKey: ['lessons'] })
    },
    onError: (error) =>
      showToast({ type: 'error', body: `The lesson was not changed. ${error.message}` }),
  })
  const button = (label: string, status: LessonStatus) => (
    <Button
      label={label}
      isLoading={change.isPending && change.variables.to === status}
      isDisabled={change.isPending && change.variables.to !== status}
      onClick={() => change.mutate({ to: status, from: lesson.status })}
    />
  )
  return (
    <HStack gap={2}>
      {lesson.status === 'pinned' ? button('Unpin', 'active') : button('Pin', 'pinned')}
      {lesson.status === 'retired' ? button('Restore', 'active') : button('Retire', 'retired')}
    </HStack>
  )
}

/** What we earned beside what the best price would have earned, for one past day. */
function Compare({ result }: { result: PastResult }) {
  const most = Math.max(result.earned, result.couldEarn, 1)
  const bars = [
    { label: 'We earned', price: `with ${discount(result.tried)} by closing`, value: result.earned },
    { label: 'Could have earned', price: `with ${discount(result.best)} all day`, value: result.couldEarn, isBest: true },
  ]
  return (
    <div className="compare">
      <Text type="supporting" color="secondary">Day {result.day}</Text>
      {bars.map(({ label, price, value, isBest }) => (
        <div key={label} className="compare-bar" data-best={isBest}>
          <span>{label} <small>{price}</small></span>
          <strong>{rupees(value)}</strong>
          <i style={{ width: `${(value / most) * 100}%` }} />
        </div>
      ))}
    </div>
  )
}

function LessonCard({ lesson, isFound }: { lesson: Lesson; isFound: boolean }) {
  const user = useUser()
  const lines = lesson.evidence.split('\n').filter(Boolean)
  const results = lines.flatMap((line) => pastResult(line) ?? [])
  const others = lines.filter((line) => pastResult(line) === null)
  const [latest, ...earlier] = results.toReversed()
  const { suggested_discount: suggested } = lesson
  const more = suggested !== null && extraAdvice(lesson)
  return (
    <li className="lesson" id={`lesson-${lesson.lesson_id}`} data-found={isFound} data-status={lesson.status} data-food={lesson.category ?? ''}>
      <div className="lesson-top">
        <ProductArt sku={PICTURE[lesson.category ?? ''] ?? ''} size={76} />
        <VStack gap={1} align="start">
          {lesson.status === 'pinned' ? (
            <Badge {...STATUS.pinned} icon={<Pin size={13} aria-hidden />} className="is-pinned" />
          ) : (
            <Badge {...STATUS[lesson.status]} />
          )}
          <Heading level={2} className="lesson-advice" data-long={suggested === null}>
            {suggested === null ? lesson.advice : suggested > 0 ? discount(suggested) : 'Keep full price'}
          </Heading>
          <Text>{situation(lesson.situation)}</Text>
        </VStack>
      </div>
      <div className="lesson-body">
        {more && <Text>{more}</Text>}
        {latest && <Compare result={latest} />}
        {others.map((line) => <Text key={line}>{evidenceText(line)}</Text>)}
        {earlier.length > 0 && (
          <Collapsible defaultIsOpen={false} trigger={<Text type="supporting" color="secondary">Earlier days</Text>}>
            {earlier.map((result, i) => <Compare key={i} result={result} />)}
          </Collapsible>
        )}
        <div className="lesson-foot">
          <Text type="supporting" color="secondary">
            {lesson.times_used === 0
              ? 'Not tested yet'
              : `${percent(confidence(lesson.alpha, lesson.beta))} sure, used ${lesson.times_used} ${lesson.times_used === 1 ? 'time' : 'times'}`}
          </Text>
          {user.role === 'manager' && <Actions lesson={lesson} />}
        </div>
      </div>
    </li>
  )
}

export function Lessons() {
  const [filter, setFilter] = useState<LessonStatus | 'all'>('all')
  const lessons = useQuery(queries.lessons)
  const [search] = useSearchParams()
  const shown = search.get('show')
  const isLoaded = lessons.data !== undefined

  // A proposal links to the lesson it used: bring it into view. Its card is also outlined.
  useEffect(() => {
    if (isLoaded && shown) document.getElementById(`lesson-${shown}`)?.scrollIntoView({ block: 'center' })
  }, [isLoaded, shown])

  const count = (...statuses: LessonStatus[]) =>
    lessons.data?.filter((lesson) => statuses.includes(lesson.status)).length
  const rows = (lessons.data ?? [])
    .filter((lesson) => filter === 'all' || lesson.status === filter)
    .sort(
      (a, b) =>
        ORDER.indexOf(a.status) - ORDER.indexOf(b.status) ||
        confidence(b.alpha, b.beta) - confidence(a.alpha, a.beta),
    )

  return (
    <Page
      title="Lessons"
      intro="What the system learned from past days. Agents always see a pinned lesson first and never see a retired one."
      photo="farmer"
      stats={[
        { label: 'In use by the agents', value: count('pinned', 'active') },
        { label: 'Waiting to be proven', value: count('candidate') },
        { label: 'Retired', value: count('retired') },
      ]}
    >
      <div className="lesson-filter">
        <SegmentedControl
          label="Filter by status"
          value={filter}
          onChange={(value) => setFilter(value as LessonStatus | 'all')}
        >
          <SegmentedControlItem value="all" label="All" />
          {ORDER.map((status) => (
            <SegmentedControlItem key={status} value={status} label={STATUS[status].label} />
          ))}
        </SegmentedControl>
      </div>
      <LoadError what="lessons" error={lessons.error} />
      {lessons.data ? (
        rows.length > 0 ? (
          <ul className="lessons">
            {rows.map((lesson) => <LessonCard key={lesson.lesson_id} lesson={lesson} isFound={lesson.lesson_id === shown} />)}
          </ul>
        ) : (
          <PictureNote
            skus={['SALAD', 'BREAD', 'MILK']}
            title={filter === 'all' ? 'No lessons yet' : 'No lessons with this status'}
            text={filter === 'all' ? 'The first ones are written after a day closes.' : undefined}
          />
        )
      ) : (
        lessons.isPending && <Skeleton height={320} />
      )}
    </Page>
  )
}
