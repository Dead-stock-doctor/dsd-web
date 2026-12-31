import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Selector } from '@astryxdesign/core/Selector'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { ApprovalRow, DailyReport } from '../api'
import { agentName, percent, rupees, wholeRupees } from '../format'
import { LoadError, Page, type Stat } from '../Page'
import { PictureNote } from '../PictureNote'
import { queries } from '../queries'
import { B2bExperiment } from './B2bExperiment'
import { dayLabel, perDay, sharedDays, toCsv, totals } from './businessReport'
import { Chart } from './LearningCurve'

type Mode = 'on' | 'off'
const ALL = 'all'

function kpis(rows: DailyReport[]): Stat[] {
  const t = totals(rows)
  return [
    { label: 'Revenue', value: wholeRupees(t.revenue) },
    { label: 'Gross margin', value: wholeRupees(t.margin) },
    { label: 'Margin after waste', value: wholeRupees(t.marginAfterWaste), isHighlight: true },
    { label: 'Margin share', value: t.marginShare === null ? '–' : percent(t.marginShare) },
    { label: 'Given away in markdowns', value: wholeRupees(t.markdown) },
    { label: 'Wasted', value: `${t.wasted} units (${wholeRupees(t.wasteValue)})` },
    { label: 'Earned beyond no markdown', value: t.recovered === null ? '–' : wholeRupees(t.recovered) },
  ]
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  URL.revokeObjectURL(url)
}

const approvalColumns = [
  { key: 'sim_day', header: 'When', width: pixel(110), renderCell: (row: ApprovalRow) => `Day ${row.sim_day}, ${row.sim_hour}:00` },
  { key: 'sku', header: 'Product', width: pixel(140) },
  { key: 'agent', header: 'Agent', width: pixel(130), renderCell: (row: ApprovalRow) => agentName(row.agent) },
  { key: 'tier', header: 'Tier', width: pixel(100), renderCell: (row: ApprovalRow) => (row.tier === 'auto' ? 'Automatic' : 'Manager') },
  { key: 'proposed_price', header: 'Proposed', width: pixel(110), renderCell: (row: ApprovalRow) => (row.proposed_price === null ? '–' : rupees(row.proposed_price)) },
  { key: 'final_price', header: 'Final', width: pixel(110), renderCell: (row: ApprovalRow) => (row.final_price === null ? '–' : rupees(row.final_price)) },
  { key: 'override', header: 'Changed', width: pixel(90), renderCell: (row: ApprovalRow) => (row.override ? 'Yes' : 'No') },
  { key: 'approved_by', header: 'Approved by', width: pixel(220), renderCell: (row: ApprovalRow) => row.approved_by ?? '–' },
  { key: 'lesson_ids', header: 'Lessons', width: pixel(90), renderCell: (row: ApprovalRow) => String(row.lesson_ids.length) },
]

const choices = (values: (string | number)[], all: string, label: (value: string) => string = (v) => v) => [
  { value: ALL, label: all },
  ...[...new Set(values.map(String))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((value) => ({ value, label: label(value) })),
]

export default function Business() {
  const daily = useQuery(queries.dailyReport)
  const rows = useMemo(() => daily.data ?? [], [daily.data])
  const days = [...new Set(rows.map((row) => row.sim_day))].sort((a, b) => a - b)
  const hasBoth = rows.some((row) => row.learning_on) && rows.some((row) => !row.learning_on)
  const [mode, setMode] = useState<Mode>('on')
  const [first, setFirst] = useState<string>(ALL)
  const [last, setLast] = useState<string>(ALL)
  const inRange = (day: number) => (first === ALL || day >= Number(first)) && (last === ALL || day <= Number(last))
  const shownMode: Mode = hasBoth ? mode : rows.some((row) => row.learning_on) ? 'on' : 'off'
  const chosen = rows.filter((row) => inRange(row.sim_day))
  // With both runs, totals cover only the days both have, so on and off are compared over the same days (D68).
  const shared = sharedDays(chosen)
  const forKpis = chosen.filter(
    (row) => row.learning_on === (shownMode === 'on') && (!hasBoth || shared.has(row.sim_day)),
  )
  const left = hasBoth ? [...new Set(chosen.map((row) => row.sim_day))].filter((day) => !shared.has(day)) : []
  const partial = chosen.some((row) => !row.full_sales)

  const [day, setDay] = useState<string>(ALL)
  const [agent, setAgent] = useState<string>(ALL)
  const [tier, setTier] = useState<string>(ALL)
  const [approver, setApprover] = useState<string>(ALL)
  const all = useQuery(queries.approvals({}))
  const filters = { day: day === ALL ? undefined : Number(day), agent: agent === ALL ? undefined : agent,
                    tier: tier === ALL ? undefined : tier, approver: approver === ALL ? undefined : approver }
  const approvals = useQuery(queries.approvals(filters))
  const options = all.data ?? []

  return (
    <Page
      title="Business"
      intro="Profit, waste and who approved each price, from the recorded simulated run. A batch counts on the day it sold out or expired."
      photo="team"
      stats={forKpis.length > 0 ? kpis(forKpis) : undefined}
    >
      <Text type="supporting" color="secondary">Simulated store: every number comes from a recorded simulated run.</Text>
      {forKpis.length > 0 && hasBoth && (
        <Text type="supporting" color="secondary">
          {`Totals cover ${dayLabel([...shared])}, the days both runs have.`}
          {left.length > 0 && ` ${dayLabel(left).replace(/^d/, 'D')} ${left.length === 1 ? 'is' : 'are'} in the charts only.`}
        </Text>
      )}
      {partial && (
        <Banner
          status="warning"
          title="Revenue and margin on some days count only each batch's last day of sales. Waste is complete. Load a run recorded after D68 for full figures."
        />
      )}
      <LoadError what="the daily report" error={daily.error} />
      {daily.isPending && <Skeleton height={360} />}
      {daily.data?.length === 0 && (
        <PictureNote skus={['MILK', 'BREAD', 'EGGS']} title="No finished days yet" text="Close a simulated day, or load the demo run, to see the money." />
      )}
      {rows.length > 0 && (
        <>
          <HStack gap={4} wrap="wrap" vAlign="end">
            <Selector label="From day" size="lg" value={first} onChange={(value) => setFirst(value ?? ALL)} options={choices(days, 'First day', (v) => `Day ${v}`)} />
            <Selector label="To day" size="lg" value={last} onChange={(value) => setLast(value ?? ALL)} options={choices(days, 'Last day', (v) => `Day ${v}`)} />
            {hasBoth && (
              <SegmentedControl label="Totals for" value={shownMode} onChange={(value) => setMode(value as Mode)} size="lg">
                <SegmentedControlItem value="on" label="Learning on" />
                <SegmentedControlItem value="off" label="Learning off" />
              </SegmentedControl>
            )}
          </HStack>
          <Card padding={5}>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2}>Gross margin per day</Heading>
                <Text color="secondary">Revenue minus what the units sold cost.</Text>
              </VStack>
              <Chart points={perDay(chosen, (row) => row.gross_margin)} label="Gross margin per day, learning on and off." />
            </VStack>
          </Card>
          <Card padding={5}>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2}>Waste per day</Heading>
                <Text color="secondary">What the units thrown away cost.</Text>
              </VStack>
              <Chart points={perDay(chosen, (row) => row.waste_value)} label="Cost of wasted units per day, learning on and off." />
            </VStack>
          </Card>
        </>
      )}
      <B2bExperiment />
      <VStack gap={4} as="section">
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Heading level={2}>Approvals</Heading>
          <Button label="Download CSV" size="md" isDisabled={!approvals.data?.length} onClick={() => approvals.data && download('approvals.csv', toCsv(approvals.data))} />
        </HStack>
        <HStack gap={4} wrap="wrap">
          <Selector label="Day" size="lg" value={day} onChange={(value) => setDay(value ?? ALL)} options={choices(options.map((r) => r.sim_day), 'All days', (v) => `Day ${v}`)} />
          <Selector label="Agent" size="lg" value={agent} onChange={(value) => setAgent(value ?? ALL)} options={choices(options.map((r) => r.agent), 'All agents', agentName)} />
          <Selector label="Tier" size="lg" value={tier} onChange={(value) => setTier(value ?? ALL)} options={[{ value: ALL, label: 'Both tiers' }, { value: 'auto', label: 'Automatic' }, { value: 'manager', label: 'Manager' }]} />
          <Selector label="Approved by" size="lg" value={approver} onChange={(value) => setApprover(value ?? ALL)} options={choices(options.flatMap((r) => (r.approved_by ? [r.approved_by] : [])), 'Anyone')} />
        </HStack>
        <LoadError what="the approvals" error={approvals.error} />
        {approvals.isPending && <Skeleton height={240} />}
        {approvals.data && <Table data={approvals.data} columns={approvalColumns} idKey="proposal_id" density="compact" />}
      </VStack>
    </Page>
  )
}
