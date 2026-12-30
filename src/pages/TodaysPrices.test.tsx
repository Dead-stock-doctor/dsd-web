// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { Batch, Label, Proposal } from '../api'
import { mockApi, renderPage } from '../test/render'
import { TodaysPrices } from './TodaysPrices'

const proposal = (change: Partial<Proposal> = {}): Proposal => ({
  proposal_id: 'p-1', run_id: 'r-1', batch_id: 'B-MILK-001', sku: 'MILK-1L', current_price: 60, list_price: 60,
  price: 42, floor_price: 38, agent: 'shelf_price', action: 'markdown', items: [], bundle_price: null,
  rationale: 'Thompson sampling picked 30% off.', lesson_ids: ['L-1'], status: 'pending', sim_day: 2, sim_hour: 9,
  created_at: '2026-01-02T09:00:00Z', ...change,
})
const BATCHES: Batch[] = [{ batch_id: 'B-MILK-001', sku: 'MILK-1L', name: 'Milk 1 L', category: 'dairy', units: 40,
  list_price: 60, price: 60, hours_to_expiry: 10, status: 'active' }]
const LABELS: Label[] = [{ batch_id: 'B-MILK-001', price: 60, updated_at: '2026-01-02T09:00:00Z' }]

function api(pending: Proposal[]) {
  return mockApi({
    'GET /api/inventory/proposals?status=pending': pending,
    'GET /api/inventory/proposals?status=auto': [proposal({ proposal_id: 'a-1', status: 'auto', price: 54, sim_hour: 8 })],
    'GET /api/inventory/proposals?status=approved': [],
    'GET /api/inventory/proposals?status=overridden': [],
    'GET /api/inventory/batches': BATCHES,
    'GET /api/simulator/labels': LABELS,
    'POST /api/inventory/proposals/p-1/approve': (init: RequestInit | undefined) =>
      ({ ...proposal({ status: 'approved' }), body: init?.body }),
  })
}

test('lists what waits for a manager and approves it as proposed', async () => {
  const fetchMock = api([proposal()])
  renderPage(<TodaysPrices />)
  expect(await screen.findByRole('heading', { name: 'Milk 1 L' })).toBeTruthy()
  expect(screen.getByText('₹42')).toBeTruthy()
  expect(screen.getAllByRole('link', { name: 'A past lesson' })[0].getAttribute('href')).toBe('/lessons?show=L-1')

  fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
  await waitFor(() => {
    const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(call?.[0]).toBe('/api/inventory/proposals/p-1/approve')
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({}) // no price: approved as proposed
  })
})

test('says all clear when nothing waits', async () => {
  api([])
  renderPage(<TodaysPrices />)
  expect(await screen.findByText('All clear')).toBeTruthy()
})

async function typePrice(value: string) {
  const input = await screen.findByLabelText('Price for Milk 1 L')
  fireEvent.change(input, { target: { value } })
  fireEvent.blur(input)
}

const approveCall = (fetchMock: ReturnType<typeof api>) =>
  fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')

test('an override below the floor cannot be sent (D64)', async () => {
  const fetchMock = api([proposal({ floor_price: 30, unit_cost: 38 })])
  renderPage(<TodaysPrices />)
  await typePrice('25')
  expect(await screen.findByText('Not allowed below the ₹30 floor')).toBeTruthy()
  const button = screen.getByRole('button', { name: 'Set to ₹25' }) as HTMLButtonElement
  expect(button.disabled || button.getAttribute('aria-disabled') === 'true').toBe(true)
  fireEvent.click(button)
  expect(approveCall(fetchMock)).toBeUndefined()
})

test('an override below unit cost asks first, then sends confirm (D64)', async () => {
  const fetchMock = api([proposal({ floor_price: 30, unit_cost: 38 })])
  renderPage(<TodaysPrices />)
  await typePrice('34')
  expect(await screen.findByText('Below the ₹38 cost')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Set to ₹34' }))
  const dialog = await screen.findByRole('alertdialog')
  expect(dialog.textContent).toContain('Sell Milk 1 L below cost?')
  expect(approveCall(fetchMock)).toBeUndefined() // nothing sent before the manager says yes

  fireEvent.click(screen.getByRole('button', { name: 'Keep the price' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(approveCall(fetchMock)).toBeUndefined()

  fireEvent.click(screen.getByRole('button', { name: 'Set to ₹34' }))
  const again = await screen.findByRole('alertdialog')
  fireEvent.click(within(again).getByRole('button', { name: 'Set to ₹34' }))
  await waitFor(() => expect(JSON.parse(String(approveCall(fetchMock)?.[1]?.body))).toEqual({ price: 34, confirm: true }))
})

test('an override at or above cost goes straight through without confirm', async () => {
  const fetchMock = api([proposal({ floor_price: 30, unit_cost: 38 })])
  renderPage(<TodaysPrices />)
  await typePrice('40')
  fireEvent.click(await screen.findByRole('button', { name: 'Set to ₹40' }))
  await waitFor(() => expect(JSON.parse(String(approveCall(fetchMock)?.[1]?.body))).toEqual({ price: 40 }))
  expect(screen.queryByRole('alertdialog')).toBeNull()
})
