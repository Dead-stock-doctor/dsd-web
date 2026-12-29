import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import { ApiError, type PostMortem, type PostMortemBatch, type PostMortemLesson } from '../api'
import { discount, rupees, situation, wholeRupees } from '../format'
import { LoadError, Page, type Stat } from '../Page'
import { PictureNote } from '../PictureNote'
import { queries } from '../queries'
import './postmortems.css'

const CRITIC = { llm: 'The AI critic', rules: 'The rule-based critic', none: 'No critic' } as const

const arm = (value: number | null) => (value === null ? 'no markdown' : discount(value))

const columns = [
  { key: 'batch_id', header: 'Batch', width: pixel(180) },
  { key: 'bucket', header: 'Hours left', width: pixel(100) },
  { key: 'chosen_arm', header: 'We chose', width: pixel(120), renderCell: (row: PostMortemBatch) => arm(row.chosen_arm) },
  { key: 'actual', header: 'Earned', width: pixel(110), renderCell: (row: PostMortemBatch) => rupees(row.actual) },
  { key: 'best_arm', header: 'Best was', width: pixel(120), renderCell: (row: PostMortemBatch) => arm(row.best_arm) },
  { key: 'best', header: 'Could earn', width: pixel(110), renderCell: (row: PostMortemBatch) => rupees(row.best) },
  { key: 'regret', header: 'Missed', width: pixel(110), renderCell: (row: PostMortemBatch) => rupees(row.regret) },
]

/** The days that have a finished night, newest last. */
function useDays() {
  const curve = useQuery(queries.curve)
  return { days: curve.data?.map((point) => point.sim_day), error: curve.error, isPending: curve.isPending }
}

function headline(pm: PostMortem): Stat[] {
  const amount = (value: number | null) => (value === null ? '–' : wholeRupees(value))
  return [
    { label: 'Missed with learning on', value: amount(pm.regret_on), isHighlight: pm.learning_on },
    { label: 'Missed with learning off', value: amount(pm.regret_off), isHighlight: !pm.learning_on },
    { label: 'Batches judged', value: pm.batches },
    { label: 'Lessons that night', value: pm.lessons.length },
  ]
}

function LessonItem({ lesson }: { lesson: PostMortemLesson }) {
  const advice =
    lesson.suggested_discount === null ? lesson.advice : `${discount(lesson.suggested_discount)}: ${lesson.advice ?? ''}`
  return (
    <li className="pm-lesson">
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Badge label={lesson.outcome === 'created' ? 'New' : 'Confirmed'} variant={lesson.outcome === 'created' ? 'blue' : 'green'} />
        {lesson.status && <Text type="supporting" color="secondary">now {lesson.status}</Text>}
      </HStack>
      {lesson.situation ? (
        <VStack gap={1}>
          <Text weight="bold">{situation(lesson.situation)}</Text>
          {advice && <Text>{advice}</Text>}
        </VStack>
      ) : (
        <Text color="secondary">This lesson is no longer in memory.</Text>
      )}
      <Token label="Open in Lessons" size="sm" color="green" href={`/lessons?show=${encodeURIComponent(lesson.lesson_id)}`} />
    </li>
  )
}

function DayPicker({ days, day, onChange }: { days: number[]; day: number; onChange: (day: number) => void }) {
  const at = days.indexOf(day)
  return (
    <HStack gap={2} vAlign="center">
      <Button label="Previous day" variant="ghost" isDisabled={at <= 0} onClick={() => onChange(days[at - 1])} />
      <Heading level={2} aria-live="polite">Day {day}</Heading>
      <Button label="Next day" variant="ghost" isDisabled={at < 0 || at >= days.length - 1} onClick={() => onChange(days[at + 1])} />
    </HStack>
  )
}

export default function PostMortems() {
  const { days, error: daysError, isPending } = useDays()
  const [search, setSearch] = useSearchParams()
  const asked = Number(search.get('day'))
  const day = days?.includes(asked) ? asked : days?.at(-1)
  const pm = useQuery({ ...queries.postMortem(day ?? 0), enabled: day !== undefined })
  const missing = pm.error instanceof ApiError && pm.error.status === 404

  return (
    <Page
      title="Post-mortems"
      intro="What each night's review found: the money missed, the batches that missed most, and the lessons the critic wrote."
      photo="harvest"
      stats={pm.data && headline(pm.data)}
    >
      <LoadError what="the days" error={daysError} />
      {isPending && <Skeleton height={320} />}
      {days?.length === 0 && (
        <PictureNote skus={['MILK', 'BREAD', 'SALAD']} title="No nights yet" text="Close a simulated day to see its post-mortem." />
      )}
      {days && day !== undefined && (
        <>
          <DayPicker days={days} day={day} onChange={(next) => setSearch({ day: String(next) })} />
          {!missing && <LoadError what="the post-mortem" error={pm.error} />}
          {missing && <Text color="secondary">Day {day} has no finished night yet.</Text>}
          {pm.isPending && <Skeleton height={240} />}
          {pm.data && (
            <>
              <Card padding={5}>
                <VStack gap={3}>
                  <VStack gap={1}>
                    <Heading level={2}>The three batches that missed most</Heading>
                    <Text color="secondary">
                      Replay tried every discount on the same shoppers. Learning was {pm.data.learning_on ? 'on' : 'off'} for this run.
                    </Text>
                  </VStack>
                  {pm.data.worst_batches.length > 0 ? (
                    <Table data={pm.data.worst_batches} columns={columns} idKey="batch_id" density="compact" />
                  ) : (
                    <Text color="secondary">No batch was judged that night.</Text>
                  )}
                </VStack>
              </Card>
              <Card padding={5}>
                <VStack gap={3}>
                  <VStack gap={1}>
                    <Heading level={2}>The critic's lessons</Heading>
                    <Text color="secondary">
                      {pm.data.critic ? `${CRITIC[pm.data.critic]} reviewed the night.` : 'Learning was off: no critic ran.'}
                    </Text>
                  </VStack>
                  {pm.data.lessons.length > 0 ? (
                    <ul className="pm-lessons">
                      {pm.data.lessons.map((lesson) => <LessonItem key={lesson.lesson_id} lesson={lesson} />)}
                    </ul>
                  ) : (
                    <Text color="secondary">No lesson was written or confirmed that night.</Text>
                  )}
                </VStack>
              </Card>
            </>
          )}
        </>
      )}
    </Page>
  )
}
