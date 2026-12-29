// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react'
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
