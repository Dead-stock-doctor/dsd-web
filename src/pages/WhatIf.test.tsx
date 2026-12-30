// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { OutcomeView, ScenarioRequest, WhatIfParse } from '../api'
import { mockApi, renderPage } from '../test/render'
import WhatIf from './WhatIf'

const CURVE = [1, 2, 3].map((sim_day) => ({ sim_day, regret_on: 100, regret_off: 120 }))
const batch = (batch_id: string, category: string, unit_cost: number) => ({
  batch_id, sku: batch_id, name: batch_id, category, units: 0, unit_cost, list_price: 60, price: 60,
  hours_to_expiry: 0, status: 'expired',
})
const BATCHES = [batch('B-MILK-003', 'dairy', 40), batch('B-BREAD-003', 'bakery', 20)]
const outcome = (batch_id: string, category: string, revenue: number, units_sold: number, units_wasted: number,
  learning_on = true, acted = false): OutcomeView => ({
  learning_on, sim_day: 3, batch_id, category, revenue, units_sold, units_wasted,
  actions: acted ? [{ agent: 'shelf_price', action: 'markdown', discount: 0.2, price: 48, sim_hour: 15 }] : [],
})
const ON = [outcome('B-BREAD-003', 'bakery', 450, 15, 2), outcome('B-MILK-003', 'dairy', 1500, 30, 5, true, true)]
const OFF = [outcome('B-BREAD-003', 'bakery', 400, 14, 3, false), outcome('B-MILK-003', 'dairy', 1200, 25, 10, false)]

/** What the fake simulator answers: a fixed result per batch and discount. */
const SIMULATED: Record<string, Record<number, [number, number, number]>> = {
  'B-MILK-003': { 0: [20, 1000, 10], 0.3: [34, 1428, 1], 0.2: [33, 1300, 2] },
  'B-BREAD-003': { 0: [14, 630, 3], 0.3: [17, 535.5, 0] },
}
const ACTUAL: Record<string, [number, number, number]> = { 'B-MILK-003': [30, 1500, 5], 'B-BREAD-003': [15, 450, 2] }
const CATEGORY: Record<string, string> = { dairy: 'B-MILK-003', bakery: 'B-BREAD-003' }
const result = ([units_sold, revenue, units_wasted]: [number, number, number]) => ({
  units_sold, revenue, units_left: units_wasted, units_wasted, units_carried: 0,
})

function scenario(init: RequestInit | undefined) {
  const body = JSON.parse(String(init?.body)) as ScenarioRequest
  return {
    sim_day: body.sim_day, simulated: true,
    batches: body.actions.map((a) => {
      const id = a.batch_id ?? CATEGORY[a.category ?? '']
      return {
        batch_id: id, sku: id, category: 'dairy', list_price: 60, price: 60 * (1 - a.discount), discount: a.discount,
        channel: a.channel ?? 'shelf', from_hour: a.from_hour ?? null, units_open: 35,
        simulated: result(SIMULATED[id][a.discount]), actual: result(ACTUAL[id]),
      }
    }),
  }
}

function api(parse?: WhatIfParse) {
  return mockApi({
    'GET /api/learning/curve': CURVE,
    'GET /api/inventory/batches': BATCHES,
    'GET /api/learning/outcomes?sim_day=3&learning=true': ON,
    'GET /api/learning/outcomes?sim_day=3&learning=false': OFF,
    'GET /api/learning/outcomes?sim_day=2&learning=true': [],
    'GET /api/learning/outcomes?sim_day=2&learning=false': [],
    'POST /api/simulator/scenario': scenario,
    ...(parse ? { 'POST /api/learning/whatif/parse': parse } : {}),
  })
}

const scenarioCalls = (fetchMock: ReturnType<typeof api>) =>
  fetchMock.mock.calls
    .filter(([url, init]) => url === '/api/simulator/scenario' && init?.method === 'POST')
    .map(([, init]) => JSON.parse(String(init?.body)) as ScenarioRequest)

test('compares the four presets over the latest day, every result labelled Simulated', async () => {
  const fetchMock = api()
  renderPage(<WhatIf />)
  expect(await screen.findByText('₹1,950')).toBeTruthy() // what the system did: 450 + 1500
  expect(screen.getByText('₹1,630')).toBeTruthy() // never discount: 630 + 1000, replayed
  expect(screen.getByText('₹1,878')).toBeTruthy() // 30% at 14:00 on the at-risk milk (1428) + the bread as recorded (450)
  expect(screen.getByText('₹1,600')).toBeTruthy() // learning off: 400 + 1200
  expect(screen.getByText('₹210')).toBeTruthy() // margin: 1500 - 35 x 40 + 450 - 17 x 20
  expect(screen.getAllByText('Simulated').length).toBeGreaterThanOrEqual(2)
  const calls = scenarioCalls(fetchMock)
  expect(calls).toContainEqual({ sim_day: 3, real_offers: false, actions: [
    { batch_id: 'B-BREAD-003', discount: 0 }, { batch_id: 'B-MILK-003', discount: 0 }] })
  expect(calls).toContainEqual({ sim_day: 3, actions: [{ batch_id: 'B-MILK-003', discount: 0.3, from_hour: 14 }] })
})

test('runs a scenario against what happened, and holds up to three side by side', async () => {
  const fetchMock = api()
  renderPage(<WhatIf />)
  const run = await screen.findByRole('button', { name: 'Run scenario 1' })
  await waitFor(() => expect(run.getAttribute('aria-disabled')).not.toBe('true'))
  fireEvent.click(run)
  expect(await screen.findByText('What happened')).toBeTruthy()
  expect(scenarioCalls(fetchMock)).toContainEqual(
    { sim_day: 3, actions: [{ batch_id: 'B-BREAD-003', discount: 0.3, from_hour: 14, channel: 'shelf' }] })
  expect(screen.getByText('₹535.50')).toBeTruthy() // the what-if
  expect(screen.getAllByText('₹450').length).toBeGreaterThanOrEqual(1) // what happened
  const add = screen.getByRole('button', { name: 'Add a scenario' })
  fireEvent.click(add)
  fireEvent.click(add)
  expect(screen.getByRole('button', { name: 'Run scenario 3' })).toBeTruthy()
  expect(add.getAttribute('aria-disabled')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: 'Remove scenario 2' }))
  expect(screen.queryByRole('button', { name: 'Run scenario 3' })).toBeNull()
})

test('shows the parsed question and runs it only after it is confirmed', async () => {
  const parsed: WhatIfParse = {
    out_of_scope: false, message: null, reason: null, preset: null,
    scenario: { sim_day: 3, batch_id: null, category: 'dairy', hour: 18, action: 'offer', discount: 0.2 },
  }
  const fetchMock = api(parsed)
  renderPage(<WhatIf />)
  fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'A 20% offer on dairy at 6 pm, day 3?' } })
  fireEvent.click(screen.getByRole('button', { name: 'Read my question' }))
  expect(await screen.findByText('Is this what you meant?')).toBeTruthy()
  const params = screen.getByText('Is this what you meant?').parentElement as HTMLElement
  expect(within(params).getByText('Loyalty offer')).toBeTruthy()
  expect(within(params).getByText('18:00')).toBeTruthy()
  expect(within(params).getByText('dairy')).toBeTruthy()
  const asked = () => scenarioCalls(fetchMock).filter((call) => call.actions[0]?.category === 'dairy')
  expect(asked()).toEqual([]) // nothing ran yet
  const parseCall = fetchMock.mock.calls.find(([url]) => url === '/api/learning/whatif/parse')
  expect(JSON.parse(String(parseCall?.[1]?.body))).toEqual({ question: 'A 20% offer on dairy at 6 pm, day 3?' })
  fireEvent.click(screen.getByRole('button', { name: 'Run it' }))
  await waitFor(() => expect(asked()).toEqual(
    [{ sim_day: 3, actions: [{ category: 'dairy', discount: 0.2, from_hour: 18, channel: 'offer' }] }]))
  expect(await screen.findByText('₹1,300')).toBeTruthy()
})

test('a parsed preset shows that day in the presets', async () => {
  const fetchMock = api({ out_of_scope: false, message: null, reason: null, scenario: null,
    preset: { preset: 'never_discount', sim_day: 2 } })
  renderPage(<WhatIf />)
  fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'never discount on day 2' } })
  fireEvent.click(screen.getByRole('button', { name: 'Read my question' }))
  expect(await screen.findByText('Never discount', { selector: 'dd' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Run it' }))
  expect(await screen.findByText('You asked: Never discount, day 2')).toBeTruthy()
  await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => url === '/api/learning/outcomes?sim_day=2&learning=true')).toBe(true))
})

test('an out-of-scope question gets the polite answer and runs nothing', async () => {
  const message = 'I can answer what-if questions about prices, discounts and days'
  api({ out_of_scope: true, message, reason: null, preset: null, scenario: null })
  renderPage(<WhatIf />)
  fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'Write me a poem' } })
  fireEvent.click(screen.getByRole('button', { name: 'Read my question' }))
  expect(await screen.findByText(message)).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Run it' })).toBeNull()
})

test('says so when the question cannot be read', async () => {
  api() // no parser: the server answers an error
  renderPage(<WhatIf />)
  fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'never discount on day 2' } })
  fireEvent.click(screen.getByRole('button', { name: 'Read my question' }))
  expect(await screen.findByText('Could not read the question')).toBeTruthy()
})
