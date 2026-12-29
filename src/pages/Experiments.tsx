import { useQuery } from '@tanstack/react-query'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { CurvePoint, LearningRun } from '../api'
import { average, rupees, wholeRupees } from '../format'
import { LoadError, Page, type Stat } from '../Page'
import { PictureNote } from '../PictureNote'
import { queries } from '../queries'
import { Chart } from './LearningCurve'

/** The windows the experiment reports: the end of a 10-day and of a 30-day run. */
const WINDOWS = [
  { first: 6, last: 10 },
  { first: 21, last: 30 },
]

const runColumns = [
  { key: 'learning_on', header: 'Learning', width: pixel(110), renderCell: (row: LearningRun) => (row.learning_on ? 'On' : 'Off') },
  { key: 'first_day', header: 'Days', width: pixel(110), renderCell: (row: LearningRun) => `${row.first_day} to ${row.last_day}` },
  { key: 'days', header: 'Nights', width: pixel(90) },
  { key: 'total_regret', header: 'Missed in all', width: pixel(140), renderCell: (row: LearningRun) => wholeRupees(row.total_regret) },
  { key: 'mean_regret', header: 'Missed per day', width: pixel(140), renderCell: (row: LearningRun) => rupees(row.mean_regret) },
]

type WindowResult = { label: string; on: number | null; off: number | null; days: number }

/** Average regret on and off over a window, using only days that have both, so both describe the same days. */
function windowResult(points: CurvePoint[], first: number, last: number, label?: string): WindowResult | null {
  const both = points.filter(
    (p) => p.sim_day >= first && p.sim_day <= last && p.regret_on !== null && p.regret_off !== null,
  )
  if (both.length === 0) return null
  return {
    label: label ?? `Days ${first} to ${last}`,
    on: average(both.map((p) => p.regret_on ?? 0)),
    off: average(both.map((p) => p.regret_off ?? 0)),
    days: both.length,
  }
}

function verdict({ on, off }: WindowResult): string {
  if (on === null || off === null || off === 0) return '–'
  const change = (on - off) / off
  if (Math.abs(change) < 0.0005) return 'No change'
  return `${Math.abs(change * 100).toFixed(1)}% ${change < 0 ? 'lower' : 'higher'} with learning`
}

/** The whole run comes first: a window at the end of one run can point the other way from the totals. */
function headline(runs: LearningRun[] | undefined, whole: WindowResult | null, windows: WindowResult[]): Stat[] {
  const stats: Stat[] = [{ label: 'Runs', value: runs?.length }]
  if (whole) stats.push({ label: 'Whole run (one run)', value: verdict(whole) })
  for (const w of windows) stats.push({ label: w.label, value: verdict(w) })
  return stats
}

export default function Experiments() {
  const curve = useQuery(queries.curve)
  const runs = useQuery(queries.runs)
  const whole = windowResult(curve.data ?? [], 1, Number.MAX_SAFE_INTEGER, 'Whole run')
  const windows = WINDOWS.flatMap(({ first, last }) => windowResult(curve.data ?? [], first, last) ?? [])
  const isEmpty = curve.data?.length === 0 && runs.data?.length === 0

  return (
    <Page
      title="Experiments"
      intro="The learning experiment runs the same days twice, with learning off and then on. Lower regret is better. Each figure comes from a single run, and single runs vary a lot (±20% between repeats), so treat a small difference as noise."
      photo="team"
      stats={headline(runs.data, whole, windows)}
    >
      <LoadError what="the curve" error={curve.error} />
      <LoadError what="the runs" error={runs.error} />
      {(curve.isPending || runs.isPending) && <Skeleton height={360} />}
      {isEmpty && (
        <PictureNote
          skus={['TOMATO', 'BANANA', 'SPINACH']}
          title="No experiment yet"
          text="Run scripts/experiment.py to compare learning on and off."
        />
      )}
      {runs.data && runs.data.length > 0 && (
        <Card padding={5}>
          <VStack gap={3}>
            <Heading level={2}>Runs</Heading>
            <Table data={runs.data} columns={runColumns} idKey="learning_on" density="compact" />
          </VStack>
        </Card>
      )}
      {curve.data && curve.data.length > 0 && (
        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>Regret per day, learning on and off</Heading>
              <Text color="secondary">Money missed each day compared with the best replayed price.</Text>
            </VStack>
            <Chart points={curve.data} label="Regret per day with learning on and off. The runs table has the totals." />
          </VStack>
        </Card>
      )}
      {windows.length > 0 && (
        <Card padding={5} maxWidth={640}>
          <VStack gap={3}>
            <Heading level={2}>Average regret, whole run and its last days</Heading>
            <ul className="windows">
              {[...(whole ? [whole] : []), ...windows].map((w) => (
                <li key={w.label}>
                  <Text>
                    {w.label} ({w.days} days with both): on {w.on === null ? '–' : rupees(w.on)}, off{' '}
                    {w.off === null ? '–' : rupees(w.off)}. {verdict(w)}.
                  </Text>
                </li>
              ))}
            </ul>
          </VStack>
        </Card>
      )}
    </Page>
  )
}
