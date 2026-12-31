// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { ApprovalRow, DailyReport } from '../api'
import { mockApi, renderPage } from '../test/render'
import Business from './Business'
import { dayLabel, perDay, sharedDays, toCsv, totals } from './businessReport'

const day = (sim_day: number, learning_on: boolean, change: Partial<DailyReport> = {}): DailyReport => ({
  sim_day, learning_on, batches: 2, revenue: 3615, cost_of_goods: 2500, gross_margin: 1115, markdown_spend: 735,
  units_sold: 80, units_wasted: 10, waste_value: 380, baseline_revenue: 3450, recovered_vs_baseline: 165, full_sales: true, ...change,
})
const approval = (change: Partial<ApprovalRow> = {}): ApprovalRow => ({
  proposal_id: 'p-1', batch_id: 'B-MILK-001', sku: 'MILK-1L', agent: 'shelf_price', action: 'markdown', tier: 'manager',
  proposed_price: 45, final_price: 50, override: true, approved_by: 'demo-manager@example.com', sim_day: 2, sim_hour: 11,
  lesson_ids: ['L-1'], ...change,
})
const DAILY = [day(1, true), day(1, false, { gross_margin: 900, waste_value: 600 }), day(2, true, { revenue: 1000, gross_margin: 300 })]
const APPROVALS = [approval(), approval({ proposal_id: 'p-2', tier: 'auto', approved_by: 'guardrails', override: false, proposed_price: 54, final_price: 54, sim_day: 1 })]

function api() {
  return mockApi({
    'GET /api/learning/reports/daily': DAILY,
    'GET /api/inventory/reports/approvals': APPROVALS,
    'GET /api/inventory/reports/approvals?tier=auto': [APPROVALS[1]],
  })
}

test('totals add up the chosen days, with margin share and the recovery against no markdown', () => {
  const t = totals([day(1, true), day(2, true, { revenue: 1000, gross_margin: 300, recovered_vs_baseline: -50 })])
  expect(t.revenue).toBe(4615)
  expect(t.margin).toBe(1415)
  expect(t.marginShare).toBeCloseTo(1415 / 4615)
  expect(t.recovered).toBe(115)
  expect(totals([day(1, true, { recovered_vs_baseline: null })]).recovered).toBeNull() // not replayed: no claim
  // margin after waste: 1115 + 300 - waste 380 - 380 = 655
  expect(t.marginAfterWaste).toBe(655)
})

test('per-day points keep learning on and off apart for the shared chart', () => {
  expect(perDay(DAILY, (row) => row.gross_margin)).toEqual([
    { sim_day: 1, regret_on: 1115, regret_off: 900 },
    { sim_day: 2, regret_on: 300, regret_off: null },
  ])
})

test('the CSV has a header row and quotes values with commas', () => {
  const csv = toCsv([approval({ approved_by: 'a,b' })])
  expect(csv.split('\n')[0]).toBe('day,hour,proposal_id,batch,sku,agent,tier,proposed_price,final_price,override,approved_by,lessons')
  expect(csv.split('\n')[1]).toBe('2,11,p-1,B-MILK-001,MILK-1L,shelf_price,manager,45,50,true,"a,b",L-1')
})

test('shows the KPI row, both charts, and the approvals with proposed and final price', async () => {
  api()
  renderPage(<Business />)
  expect(await screen.findByText('Gross margin per day')).toBeTruthy()
  expect(screen.getByText('Waste per day')).toBeTruthy()
  expect(screen.getByText('Simulated store: every number comes from a recorded simulated run.')).toBeTruthy()
  // learning on has day 2, learning off does not: the totals cover day 1 only (D68)
  expect(screen.getByText('₹1,115')).toBeTruthy()
  expect(screen.getByText('Margin after waste')).toBeTruthy()
  expect(screen.getByText('Totals cover day 1, the days both runs have. Day 2 is in the charts only.')).toBeTruthy()
  expect(screen.queryByText(/count only each batch's last day/)).toBeNull()
  const table = (await screen.findAllByRole('table')).at(-1)!  // the approvals; the B2B experiment's tables come first
  await within(table).findByText('demo-manager@example.com')
  expect(within(table).getByText('₹45')).toBeTruthy()
  expect(within(table).getByText('₹50')).toBeTruthy()
  expect(within(table).getByText('Automatic')).toBeTruthy()
})

test('switching the totals to learning off shows that run', async () => {
  api()
  renderPage(<Business />)
  fireEvent.click(await screen.findByRole('radio', { name: 'Learning off' }))
  expect(await screen.findByText('₹900')).toBeTruthy()
})

test('says so when there is nothing to report', async () => {
  mockApi({ 'GET /api/learning/reports/daily': [], 'GET /api/inventory/reports/approvals': [] })
  renderPage(<Business />)
  expect(await screen.findByText('No finished days yet')).toBeTruthy()
  await waitFor(() => expect(screen.getByRole('button', { name: 'Download CSV' })).toBeTruthy())
})


test('shared days and their label', () => {
  expect([...sharedDays(DAILY)]).toEqual([1])
  expect(dayLabel([3, 1, 2])).toBe('days 1 to 3')
  expect(dayLabel([1, 4])).toBe('days 1, 4')
  expect(dayLabel([7])).toBe('day 7')
})

test('warns when a day counts only last days of sales', async () => {
  mockApi({
    'GET /api/learning/reports/daily': [day(1, true, { full_sales: false })],
    'GET /api/inventory/reports/approvals': [],
  })
  renderPage(<Business />)
  expect(await screen.findByText(/count only each batch's last day of sales/)).toBeTruthy()
})
