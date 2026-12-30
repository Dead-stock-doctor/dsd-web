import { useQuery } from '@tanstack/react-query'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Banner } from '@astryxdesign/core/Banner'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { CurvePoint, LearningAbout } from '../api'
import { compare, extraProfit, signedRupees } from '../curve'
import { average, rupees, wholeRupees } from '../format'
import { LoadError, Page, type Stat } from '../Page'
import { PictureNote } from '../PictureNote'
import { queries } from '../queries'
import { HStack } from '@astryxdesign/core/HStack'
import { Token } from '@astryxdesign/core/Token'

const SERIES = [
  { key: 'regret_on', name: 'Learning on', color: 'var(--color-accent)' },
  { key: 'regret_off', name: 'Learning off', color: '#c2417c' },
] as const

const AXIS = { fill: 'var(--color-text-secondary)', fontSize: 14 }
const GRID = 'var(--color-border)'

const amount = (value: number | null) => (value === null ? '–' : rupees(value))
const wholeAmount = (value: number | null) => (value === null ? '–' : wholeRupees(value))

const columns = [
  { key: 'sim_day', header: 'Day', width: pixel(80) },
  ...SERIES.map(({ key, name }) => ({
    key,
    header: name,
    width: pixel(140),
    renderCell: (row: CurvePoint) => amount(row[key]),
  })),
  {
    key: 'extra_profit',
    header: 'Extra profit',
    width: pixel(140),
    renderCell: (row: CurvePoint) => {
      const extra = extraProfit(row)
      return extra === null ? '–' : signedRupees(extra)
    },
  },
]

const measured = (points: CurvePoint[]) =>
  points.flatMap(({ sim_day, regret_on }) => (regret_on === null ? [] : [{ day: sim_day, missed: regret_on }]))

function headline(points: CurvePoint[]): Stat[] {
  const { days, on, off, change, profit } = compare(points)
  if (change !== null && profit !== null) {
    const isSame = Math.abs(change) < 0.0005
    const result = isSame ? 'No change' : `${Math.abs(change * 100).toFixed(1)}% ${change < 0 ? 'lower' : 'higher'}`
    return [
      { label: 'Regret with learning', value: result },
      { label: `Extra profit from better prices, ${days} days`, value: signedRupees(Math.round(profit)) },
      { label: `Average with learning on, ${days} days`, value: wholeAmount(on) },
      { label: `Average with learning off, ${days} days`, value: wholeAmount(off) },
    ]
  }
  const missed = measured(points).map((point) => point.missed)
  if (missed.length === 0) return []
  return [
    { label: 'Best day', value: wholeRupees(Math.min(...missed)) },
    { label: 'Average per day', value: wholeAmount(average(missed)) },
    { label: 'Hardest day', value: wholeRupees(Math.max(...missed)) },
  ]
}

/** The chart in one sentence. */
function summary(points: CurvePoint[]): string {
  const days = measured(points).sort((a, b) => a.missed - b.missed)
  const [best, worst] = [days[0], days.at(-1)]
  if (!best || !worst) return 'Money missed each day'
  if (best === worst) return `Day ${best.day}: ${wholeRupees(best.missed)} missed`
  return `Day ${best.day} was the best day: only ${wholeRupees(best.missed)} missed. Day ${worst.day} was the hardest, at ${wholeRupees(worst.missed)}.`
}

export function Chart({ points, label }: { points: CurvePoint[]; label: string }) {
  const series = SERIES.filter(({ key }) => points.some((point) => point[key] !== null))
  return (
    <ResponsiveContainer width="100%" height={360}>
      <AreaChart aria-label={label} data={points} margin={{ top: 8, right: 24, bottom: 24, left: 8 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis
          dataKey="sim_day"
          tick={AXIS}
          tickLine={false}
          axisLine={{ stroke: GRID }}
          label={{ value: 'Simulated day', position: 'bottom', ...AXIS }}
        />
        <YAxis
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          width={64}
          domain={[0, 'auto']}
          tickFormatter={rupees}
        />
        <Tooltip
          formatter={(value) => rupees(Number(value))}
          labelFormatter={(day) => `Day ${day}`}
          contentStyle={{
            background: 'var(--color-background-popover)',
            border: `1px solid ${GRID}`,
            borderRadius: 8,
          }}
          labelStyle={{ color: 'var(--color-text-primary)' }}
          itemStyle={{ color: 'var(--color-text-primary)' }}
        />
        <Legend
          verticalAlign="top"
          align="left"
          height={36}
          formatter={(name) => <span style={{ color: 'var(--color-text-primary)' }}>{name}</span>}
        />
        {series.map(({ key, name, color }) => (
          <Area
            key={key}
            dataKey={key}
            name={name}
            stroke={color}
            strokeWidth={3}
            fill={color}
            fillOpacity={0.14}
            dot={{ r: 6, fill: color, fillOpacity: 1, stroke: '#fff', strokeWidth: 2 }}
            activeDot={{ r: 8 }}
            isAnimationActive={false} // it redraws the chart in script on every frame
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}

/** "Simulated store, seed 42, recorded 30 Dec 2026": every number here comes from a simulated run (D65). */
export function recordedNote(about: LearningAbout | undefined): string | null {
  if (!about) return null
  const when = about.recorded_at
    ? `, recorded ${new Date(about.recorded_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
    : ''
  return `Simulated store, seed ${about.seed}${when}`
}

export default function LearningCurve() {
  const curve = useQuery(queries.curve)
  const about = useQuery(queries.about)
  return (
    <Page
      title="Learning curve"
      intro="Regret is the money lost each day compared with the best price we could have set. Lower is better."
      photo="harvest"
      stats={curve.data && headline(curve.data)}
    >
      <HStack gap={2}>
        <Token label="Post-mortems: what went wrong each day" size="sm" color="green" href="/post-mortems" />
        <Token label="Experiments: learning on against off" size="sm" color="green" href="/experiments" />
        <Token label="Business: profit, waste and approvals" size="sm" color="green" href="/business-report" />
      </HStack>
      <LoadError what="the learning curve" error={curve.error} />
      {curve.isPending && <Skeleton height={360} />}
      {curve.data?.length === 0 && (
        <PictureNote
          skus={['TOMATO', 'BANANA', 'SPINACH']}
          title="No results yet"
          text="Close a simulated day or run the 10-day experiment to draw the curve."
        />
      )}
      {curve.data && curve.data.length > 0 && (
        <>
          <Card padding={5}>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2}>{summary(curve.data)}</Heading>
                <Text color="secondary">Money missed each day. A lower point is a better day.</Text>
                {recordedNote(about.data) && <Text type="supporting" color="secondary">{recordedNote(about.data)}</Text>}
              </VStack>
              <Chart points={curve.data} label={`Money missed each day. ${summary(curve.data)} The table below has every number.`} />
            </VStack>
          </Card>
          {compare(curve.data).change === null && (
            <Banner
              status="info"
              title="Only one of the two lines has data"
              description="Run the 10-day experiment to compare the same days with learning on and off."
            />
          )}
          <Card padding={5} maxWidth={640}>
            <VStack gap={3}>
              <VStack gap={1}>
                <Heading level={2}>Regret and extra profit by day</Heading>
                <Text color="secondary">
                  Extra profit is the money learning no longer missed on the stock it had. A minus means learning did
                  worse that day. It is not the store's total profit, because each run received different stock.
                </Text>
              </VStack>
              <Table data={curve.data} columns={columns} idKey="sim_day" density="compact" />
            </VStack>
          </Card>
        </>
      )}
    </Page>
  )
}
