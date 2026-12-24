import { useQuery } from '@tanstack/react-query'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Banner } from '@astryxdesign/core/Banner'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel } from '@astryxdesign/core/Table'
import { VStack } from '@astryxdesign/core/VStack'
import type { CurvePoint } from '../api'
import { average, rupees } from '../format'
import { LoadError, Page, Stats } from '../Page'
import { queries } from '../queries'

const SERIES = [
  { key: 'regret_on', name: 'Learning on', color: 'var(--color-accent)' },
  { key: 'regret_off', name: 'Learning off', color: 'var(--color-data-categorical-orange)' },
] as const

const AXIS = { fill: 'var(--color-text-secondary)', fontSize: 12 }
const GRID = 'var(--color-border)'

const amount = (value: number | null) => (value === null ? '–' : rupees(value))

const columns = [
  { key: 'sim_day', header: 'Day', width: pixel(80) },
  ...SERIES.map(({ key, name }) => ({
    key,
    header: name,
    width: pixel(140),
    renderCell: (row: CurvePoint) => amount(row[key]),
  })),
]

/** Compared only over days that have both values, so the two averages describe the same days. */
function compare(points: CurvePoint[]) {
  const both = points.filter((point) => point.regret_on !== null && point.regret_off !== null)
  const on = average(both.map((point) => point.regret_on ?? 0))
  const off = average(both.map((point) => point.regret_off ?? 0))
  return { days: both.length, on, off, change: on !== null && off ? (on - off) / off : null }
}

function Comparison({ points }: { points: CurvePoint[] }) {
  const { days, on, off, change } = compare(points)
  if (change === null)
    return (
      <Banner
        status="info"
        title="Only one of the two lines has data"
        description="Run the 10-day experiment to compare the same days with learning on and off."
      />
    )
  const result = Math.abs(change) < 0.0005 ? 'No change' : `${Math.abs(change * 100).toFixed(1)}% ${change < 0 ? 'lower' : 'higher'}`
  return (
    <Stats
      items={[
        { label: 'Regret with learning', value: result, isHighlight: change < 0 },
        { label: `Average with learning on, ${days} days`, value: amount(on) },
        { label: `Average with learning off, ${days} days`, value: amount(off) },
      ]}
    />
  )
}

function Chart({ points }: { points: CurvePoint[] }) {
  const series = SERIES.filter(({ key }) => points.some((point) => point[key] !== null))
  return (
    <ResponsiveContainer width="100%" height={360}>
      <LineChart data={points} margin={{ top: 8, right: 24, bottom: 24, left: 8 }}>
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
          <Line
            key={key}
            dataKey={key}
            name={name}
            stroke={color}
            strokeWidth={2}
            dot={{ r: 4, fill: color, strokeWidth: 0 }}
            activeDot={{ r: 6 }}
            isAnimationActive={false} // it redraws the chart in script on every frame
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}

export default function LearningCurve() {
  const curve = useQuery(queries.curve)
  return (
    <Page
      title="Learning curve"
      intro="Regret is the money lost each day compared with the best price we could have set. Lower is better."
    >
      <LoadError what="the learning curve" error={curve.error} />
      {curve.isPending && <Skeleton height={360} />}
      {curve.data?.length === 0 && (
        <EmptyState
          title="No results yet"
          description="Close a simulated day or run the 10-day experiment to draw the curve."
        />
      )}
      {curve.data && curve.data.length > 0 && (
        <>
          <Comparison points={curve.data} />
          <Card padding={5}>
            <Chart points={curve.data} />
          </Card>
          <Card padding={5} maxWidth={480}>
            <VStack gap={3}>
              <Heading level={2}>Regret by day</Heading>
              <Table data={curve.data} columns={columns} idKey="sim_day" density="compact" />
            </VStack>
          </Card>
        </>
      )}
    </Page>
  )
}
