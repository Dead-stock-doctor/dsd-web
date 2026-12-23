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
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel } from '@astryxdesign/core/Table'
import { VStack } from '@astryxdesign/core/VStack'
import { api, type CurvePoint } from '../api'
import { rupees } from '../format'
import { LoadError, Page } from '../Page'

const SERIES = [
  { key: 'regret_on', name: 'Learning on', color: 'var(--color-data-categorical-blue)' },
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

function Chart({ points }: { points: CurvePoint[] }) {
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
        {SERIES.map(({ key, name, color }) => (
          <Line
            key={key}
            dataKey={key}
            name={name}
            stroke={color}
            strokeWidth={2}
            dot={{ r: 4, fill: color, strokeWidth: 0 }}
            activeDot={{ r: 6 }}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}

export default function LearningCurve() {
  const curve = useQuery({ queryKey: ['curve'], queryFn: api.curve, refetchInterval: 15_000 })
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
          <Chart points={curve.data} />
          <VStack gap={3} maxWidth={400}>
            <Heading level={2}>Regret by day</Heading>
            <Table data={curve.data} columns={columns} idKey="sim_day" density="compact" />
          </VStack>
        </>
      )}
    </Page>
  )
}
