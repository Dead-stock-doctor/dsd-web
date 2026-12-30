import { useMemo, useRef, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Badge } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Selector } from '@astryxdesign/core/Selector'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { VStack } from '@astryxdesign/core/VStack'
import { api, type ScenarioRequest, type WhatIfAction, type WhatIfParse } from '../api'
import { rupees } from '../format'
import { LoadError, Page } from '../Page'
import { PictureNote } from '../PictureNote'
import { outcomesQuery, queries } from '../queries'
import {
  ACTIONS,
  LAST_HOUR,
  MAX_DISCOUNT,
  MAX_SCENARIOS,
  OPEN_HOUR,
  PRESETS,
  actualLines,
  carried,
  describe,
  fromParsed,
  hourText,
  isComplete,
  loadPresets,
  simulatedLines,
  toRequest,
  totals,
  type PresetRow,
  type ScenarioForm,
  type Totals,
} from '../whatif'
import './whatif.css'

const AXIS = { fill: 'var(--color-text-secondary)', fontSize: 14 }
const GRID = 'var(--color-border)'
const SERIES = [
  { key: 'revenue', name: 'Revenue', color: 'var(--color-accent)' },
  { key: 'margin', name: 'Margin', color: '#c2417c' },
  { key: 'waste_value', name: 'Waste value', color: '#b7791f' },
] as const

const money = (value: number | null) => (value === null ? '–' : rupees(value))

/** Every result on this page is a simulation; this says so where the numbers are. */
const Simulated = () => <Badge variant="blue" label="Simulated" />

type Costs = ReadonlyMap<string, number>

function ResultHeading({ title, text }: { title: string; text?: string }) {
  return (
    <VStack gap={1}>
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Heading level={2}>{title}</Heading>
        <Simulated />
      </HStack>
      {text && <Text color="secondary">{text}</Text>}
    </VStack>
  )
}

type PresetTotals = PresetRow & { totals: Totals | null }

const presetColumns = [
  {
    key: 'label',
    header: 'Preset',
    width: pixel(300),
    renderCell: (row: PresetTotals) => (
      <VStack gap={0}>
        <Text weight="semibold">{row.label}</Text>
        <Text type="supporting" color="secondary">{row.source}{row.note ? `. ${row.note}` : ''}</Text>
      </VStack>
    ),
  },
  { key: 'units_sold', header: 'Units sold', width: pixel(110), renderCell: (row: PresetTotals) => row.totals?.units_sold ?? '–' },
  { key: 'revenue', header: 'Revenue', width: pixel(120), renderCell: (row: PresetTotals) => money(row.totals?.revenue ?? null) },
  { key: 'units_wasted', header: 'Units wasted', width: pixel(120), renderCell: (row: PresetTotals) => row.totals?.units_wasted ?? '–' },
  { key: 'waste_value', header: 'Waste value', width: pixel(120), renderCell: (row: PresetTotals) => money(row.totals?.waste_value ?? null) },
  { key: 'margin', header: 'Margin', width: pixel(120), renderCell: (row: PresetTotals) => money(row.totals?.margin ?? null) },
]

function PresetChart({ rows }: { rows: PresetTotals[] }) {
  const data = rows.flatMap(({ label, totals: t }) => (t ? [{ label, ...t }] : []))
  if (data.length === 0) return null
  return (
    <ResponsiveContainer width="100%" height={340}>
      <BarChart aria-label="Simulated revenue, margin and waste value for each preset" data={data} margin={{ top: 8, right: 24, bottom: 8, left: 8 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} interval={0} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={72} tickFormatter={rupees} />
        <Tooltip
          formatter={(value) => rupees(Number(value))}
          contentStyle={{ background: 'var(--color-background-popover)', border: `1px solid ${GRID}`, borderRadius: 8 }}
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
          <Bar key={key} dataKey={key} name={name} fill={color} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}

function Presets({ day, days, onDay, costs, asked }: {
  day: number
  days: number[]
  onDay: (day: number) => void
  costs: Costs
  asked: string | null
}) {
  const presets = useQuery({ queryKey: ['presets', day], queryFn: () => loadPresets(day), retry: false, staleTime: 60_000 })
  const rows: PresetTotals[] = (presets.data ?? []).map((row) => ({ ...row, totals: row.lines ? totals(row.lines, costs) : null }))
  const costMissing = rows.some((row) => row.lines && row.totals?.margin === null)
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <ResultHeading
          title="Presets over a day"
          text="The same day four ways. Margin is revenue minus the cost of the units sold and wasted; units still for sale the next day are stock, not waste."
        />
        <div className="whatif-day">
          <Selector
            label="Day" size="lg" value={String(day)} onChange={(value) => onDay(Number(value))}
            options={days.map((d) => ({ value: String(d), label: `Day ${d}` }))}
          />
        </div>
        {asked && <Banner status="info" title={asked} />}
        <LoadError what="the presets" error={presets.error} />
        {presets.isPending && <Skeleton height={300} />}
        {rows.length > 0 && (
          <>
            <Table data={rows} columns={presetColumns} idKey="key" density="compact" />
            {costMissing && <Text type="supporting" color="secondary">A batch's unit cost is unknown, so margin and waste value are left out.</Text>}
            <PresetChart rows={rows} />
          </>
        )}
      </VStack>
    </Card>
  )
}

type Slot = { id: number; form: ScenarioForm; request: ScenarioRequest | null }

type MetricRow = { metric: string; simulated: string; actual: string }

const metricColumns = [
  { key: 'metric', header: '', width: pixel(150) },
  { key: 'simulated', header: 'What-if', width: pixel(120) },
  { key: 'actual', header: 'What happened', width: pixel(130) },
]

function ScenarioResult({ request, costs }: { request: ScenarioRequest; costs: Costs }) {
  const result = useQuery({ queryKey: ['scenario', request], queryFn: () => api.scenario(request), retry: false, staleTime: Infinity })
  if (result.error) return <Banner status="error" title="The simulator could not answer" description={result.error.message} />
  if (!result.data) return <Skeleton height={200} />
  const what = totals(simulatedLines(result.data), costs)
  const real = totals(actualLines(result.data), costs)
  const rows: MetricRow[] = [
    { metric: 'Units sold', simulated: String(what.units_sold), actual: String(real.units_sold) },
    { metric: 'Revenue', simulated: money(what.revenue), actual: money(real.revenue) },
    { metric: 'Units wasted', simulated: String(what.units_wasted), actual: String(real.units_wasted) },
    { metric: 'Carried over', simulated: String(carried(result.data, 'simulated')), actual: String(carried(result.data, 'actual')) },
    { metric: 'Margin', simulated: money(what.margin), actual: money(real.margin) },
  ]
  const batches = result.data.batches
  return (
    <VStack gap={2}>
      <HStack gap={2} vAlign="center"><Simulated /><Text type="supporting" color="secondary">{batches.length === 1 ? batches[0].batch_id : `${batches.length} batches`}</Text></HStack>
      <Table data={rows} columns={metricColumns} idKey="metric" density="compact" />
    </VStack>
  )
}

function ScenarioCard({ number, slot, days, costs, onChange, onRun, onRemove }: {
  number: number
  slot: Slot
  days: number[]
  costs: Costs
  onChange: (form: ScenarioForm) => void
  onRun: (form: ScenarioForm) => void
  onRemove?: () => void
}) {
  const { form } = slot
  const outcomes = useQuery(outcomesQuery(form.day, true))
  const batchIds = (outcomes.data ?? []).map((o) => o.batch_id)
  const categories = [...new Set((outcomes.data ?? []).map((o) => o.category))].sort()
  const set = (change: Partial<ScenarioForm>) => onChange({ ...form, ...change })
  const batch = form.batch || batchIds[0] || ''
  const category = form.category || categories[0] || ''
  const shown = { ...form, batch, category }
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Heading level={3}>Scenario {number}</Heading>
          {onRemove && <Button label="Remove" aria-label={`Remove scenario ${number}`} size="sm" onClick={onRemove} />}
        </HStack>
        <Selector
          label="Day" value={String(form.day)} onChange={(value) => set({ day: Number(value), batch: '', category: '' })}
          options={days.map((d) => ({ value: String(d), label: `Day ${d}` }))}
        />
        <SegmentedControl label="Apply to" value={form.target} onChange={(value) => set({ target: value as ScenarioForm['target'] })}>
          <SegmentedControlItem value="batch" label="One batch" />
          <SegmentedControlItem value="category" label="A category" />
        </SegmentedControl>
        {form.target === 'batch' ? (
          <Selector
            label="Batch" value={batch} onChange={(value) => set({ batch: value })} isLoading={outcomes.isPending}
            options={batchIds.map((id) => ({ value: id, label: id }))} hasSearch={batchIds.length > 8}
          />
        ) : (
          <Selector
            label="Category" value={category} onChange={(value) => set({ category: value })} isLoading={outcomes.isPending}
            options={categories.map((c) => ({ value: c, label: c }))}
          />
        )}
        <SegmentedControl label="Action" value={form.action} onChange={(value) => set({ action: value as WhatIfAction })}>
          {Object.entries(ACTIONS).map(([value, label]) => <SegmentedControlItem key={value} value={value} label={label} />)}
        </SegmentedControl>
        {form.action === 'bundle' && <Text type="supporting" color="secondary">Simulated as a price cut on the batch at the bundle's discount.</Text>}
        {form.action === 'offer' && <Text type="supporting" color="secondary">Loyalty members redeem it from that hour; the shelf keeps its real prices.</Text>}
        <HStack gap={3} wrap="wrap">
          <NumberInput
            label="From hour" value={form.hour} min={OPEN_HOUR} max={LAST_HOUR} isIntegerOnly isWheelEnabled={false} width={120}
            onChange={(value) => set({ hour: value })} formatValue={(value) => hourText(value)}
          />
          <NumberInput
            label="Discount" value={form.percent} min={0} max={MAX_DISCOUNT * 100} isIntegerOnly isWheelEnabled={false} width={120}
            units="%" onChange={(value) => set({ percent: value })}
          />
        </HStack>
        <Button
          label="Run" aria-label={`Run scenario ${number}`} variant="primary" isDisabled={!isComplete(shown)}
          onClick={() => onRun(shown)}
        />
        {slot.request && <ScenarioResult request={slot.request} costs={costs} />}
      </VStack>
    </Card>
  )
}

function AskBox({ onRun }: { onRun: (parsed: WhatIfParse) => void }) {
  const [question, setQuestion] = useState('')
  const parse = useMutation({ mutationFn: (text: string) => api.parseWhatIf(text) })
  const parsed = parse.data
  const params: [string, string][] | null = parsed?.preset
    ? [['Preset', PRESETS[parsed.preset.preset].label], ['Day', String(parsed.preset.sim_day)]]
    : parsed?.scenario ? describe(parsed.scenario) : null
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <VStack gap={1}>
          <Heading level={2}>Ask a question</Heading>
          <Text color="secondary">For example: "What if we had taken 30% off the milk at 2 pm on day 7?" You check what was understood before anything runs.</Text>
        </VStack>
        <TextArea label="Your question" value={question} onChange={setQuestion} maxLength={500} rows={2} width="100%" />
        <HStack gap={3}>
          <Button label="Read my question" isDisabled={!question.trim()} isLoading={parse.isPending} onClick={() => parse.mutate(question.trim())} />
        </HStack>
        {parse.error && <Banner status="error" title="Could not read the question" description={parse.error.message} />}
        {parsed?.out_of_scope && <Banner status="info" title={parsed.message ?? ''} description={parsed.reason ?? undefined} />}
        {params && (
          <VStack gap={2}>
            <Text weight="semibold">Is this what you meant?</Text>
            <dl className="whatif-params">
              {params.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
            </dl>
            <HStack gap={3}>
              <Button label="Run it" variant="primary" onClick={() => { onRun(parsed as WhatIfParse); parse.reset() }} />
              <Button label="Cancel" onClick={() => parse.reset()} />
            </HStack>
          </VStack>
        )}
      </VStack>
    </Card>
  )
}

export default function WhatIf() {
  const curve = useQuery(queries.curve)
  const batches = useQuery(queries.batches)
  const days = useMemo(() => (curve.data ?? []).filter((p) => p.regret_on !== null).map((p) => p.sim_day), [curve.data])
  const costs: Costs = useMemo(
    () => new Map((batches.data ?? []).flatMap((b) => (b.unit_cost === undefined ? [] : [[b.batch_id, b.unit_cost] as const]))),
    [batches.data],
  )
  const [presetDay, setPresetDay] = useState<number | null>(null)
  const [asked, setAsked] = useState<string | null>(null)
  const [slots, setSlots] = useState<Slot[]>([])
  const nextId = useRef(1)
  const presetsRef = useRef<HTMLDivElement>(null)
  const latest = days.at(-1)
  const day = presetDay ?? latest

  const blank = (id: number, d: number): Slot => ({
    id,
    form: { day: d, target: 'batch', batch: '', category: '', hour: 14, action: 'discount', percent: 30 },
    request: null,
  })
  // Until the manager changes anything, one empty scenario for the latest day (id 0, so it keeps its place).
  const shownSlots = slots.length > 0 || latest === undefined ? slots : [blank(0, latest)]
  const update = (id: number, change: Partial<Slot>) =>
    setSlots(shownSlots.map((slot) => (slot.id === id ? { ...slot, ...change } : slot)))

  function runParsed(parsed: WhatIfParse) {
    if (parsed.preset) {
      setPresetDay(parsed.preset.sim_day)
      setAsked(`You asked: ${PRESETS[parsed.preset.preset].label}, day ${parsed.preset.sim_day}`)
      presetsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    if (!parsed.scenario) return
    const form = fromParsed(parsed.scenario)
    const slot: Slot = { id: nextId.current++, form, request: toRequest(form) }
    const ran = shownSlots.filter((s) => s.request !== null) // an empty form gives way to the question
    setSlots(ran.length >= MAX_SCENARIOS ? [...ran.slice(1), slot] : [...ran, slot])
  }

  return (
    <Page
      title="What-if"
      intro="Try a different price, bundle or loyalty offer on a day that already happened and see what the same shoppers would have bought. Nothing here changes the store: every result is a simulation."
      photo="harvest"
    >
      <LoadError what="the recorded days" error={curve.error} />
      {curve.isPending && <Skeleton height={360} />}
      {curve.data && days.length === 0 && (
        <PictureNote skus={['TOMATO', 'BANANA', 'SPINACH']} title="No days to replay yet" text="Run the 10-day experiment or load the demo snapshot first." />
      )}
      {day !== undefined && (
        <>
          <AskBox onRun={runParsed} />
          <div ref={presetsRef}>
            <Presets day={day} days={days} onDay={(d) => { setPresetDay(d); setAsked(null) }} costs={costs} asked={asked} />
          </div>
          <VStack gap={3}>
            <HStack gap={3} vAlign="center" wrap="wrap">
              <Heading level={2}>Your scenarios</Heading>
              <Simulated />
              <Button
                label="Add a scenario" isDisabled={shownSlots.length >= MAX_SCENARIOS}
                onClick={() => setSlots([...shownSlots, blank(nextId.current++, day)])}
              />
            </HStack>
            <Text color="secondary">Up to {MAX_SCENARIOS} side by side, each against what really happened that day.</Text>
            <div className="whatif-scenarios">
              {shownSlots.map((slot, i) => (
                <ScenarioCard
                  key={slot.id} number={i + 1} slot={slot} days={days} costs={costs}
                  onChange={(form) => update(slot.id, { form })}
                  onRun={(form) => update(slot.id, { form, request: toRequest(form) })}
                  onRemove={shownSlots.length > 1 ? () => setSlots(shownSlots.filter((s) => s.id !== slot.id)) : undefined}
                />
              ))}
            </div>
          </VStack>
        </>
      )}
    </Page>
  )
}
