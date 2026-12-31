// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { mockApi, renderPage } from '../test/render'
import Demo from './Demo'
import { EMPTY_NOTE, STEPS, stepFrom } from './demoSteps'

const empty = {
  'GET /api/inventory/batches': [],
  'GET /api/simulator/labels': [],
  'GET /api/inventory/proposals?status=pending': [],
  'GET /api/inventory/proposals?status=auto': [],
  'GET /api/inventory/proposals?status=approved': [],
  'GET /api/inventory/proposals?status=overridden': [],
  'GET /api/orchestrator/offers?status=all': [],
  'GET /api/memory/lessons': [],
  'GET /api/learning/curve': [],
}

const where = () => screen.getByTestId('where').textContent

test('opens on step 1, the start of the day', async () => {
  mockApi(empty)
  renderPage(<Demo />, { path: '/demo' })
  expect(screen.getByRole('heading', { level: 2, name: 'Start of day' })).toBeTruthy()
  expect(screen.getByText('Step 1 of 9')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Step 1: Start of day' }).getAttribute('aria-current')).toBe('step')
})

test('Next and Previous move between steps and keep the step in the address', async () => {
  mockApi(empty)
  const user = userEvent.setup()
  renderPage(<Demo />, { path: '/demo' })
  await user.click(screen.getByRole('button', { name: 'Next' }))
  expect(screen.getByRole('heading', { level: 2, name: 'The Watchdog flags a batch' })).toBeTruthy()
  expect(where()).toBe('/demo?step=2')
  await user.click(screen.getByRole('button', { name: 'Next' }))
  expect(where()).toBe('/demo?step=3')
  await user.click(screen.getByRole('button', { name: 'Previous' }))
  expect(screen.getByRole('heading', { level: 2, name: 'The Watchdog flags a batch' })).toBeTruthy()
  expect(where()).toBe('/demo?step=2')
})

test('the arrow keys and the step dots move too', async () => {
  mockApi(empty)
  const user = userEvent.setup()
  renderPage(<Demo />, { path: '/demo?step=4' })
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  expect(await screen.findByRole('heading', { level: 2, name: 'Manager approval' })).toBeTruthy()
  fireEvent.keyDown(window, { key: 'ArrowLeft' })
  fireEvent.keyDown(window, { key: 'ArrowLeft' })
  expect(await screen.findByRole('heading', { level: 2, name: 'Agents propose' })).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Step 9: The learning curve' }))
  expect(where()).toBe('/demo?step=9')
  const next = screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement
  expect(next.disabled || next.getAttribute('aria-disabled') === 'true').toBe(true)
})

test('a deep link opens its step; a bad step opens step 1', () => {
  mockApi(empty)
  renderPage(<Demo />, { path: '/demo?step=7' })
  expect(screen.getByRole('heading', { level: 2, name: 'The nightly lesson' })).toBeTruthy()
  expect(stepFrom('0')).toBe(1)
  expect(stepFrom('10')).toBe(1)
  expect(stepFrom('abc')).toBe(1)
  expect(stepFrom(null)).toBe(1)
  expect(stepFrom('9')).toBe(9)
})

test.each([1, 2, 3, 4, 5, 6, 7, 8, 9])('step %i asks for the demo snapshot when there is no live data', async (step) => {
  mockApi(empty)
  renderPage(<Demo />, { path: `/demo?step=${step}` })
  expect(await screen.findByText(EMPTY_NOTE)).toBeTruthy()
})

test('the recorded numbers are labelled with where they came from', async () => {
  mockApi(empty)
  renderPage(<Demo />, { path: '/demo?step=9' })
  expect(await screen.findByText(/Recorded seed-42 10-day demo run, days 6–10/)).toBeTruthy()
  expect(screen.getByText(/₹465 with learning off against ₹246.80 with learning on/)).toBeTruthy()
})

test('every step links to a real page of the dashboard', () => {
  const routes = ['/today', '/inventory', '/offers', '/lessons', '/learning-curve']
  for (const { link } of STEPS) expect(routes).toContain(link.href)
  mockApi(empty)
  renderPage(<Demo />, { path: '/demo?step=6' })
  expect(screen.getByText('Offers').closest('a')?.getAttribute('href')).toBe('/offers')
})

test('shows live data when there is some', async () => {
  mockApi({
    ...empty,
    'GET /api/learning/curve': [
      { sim_day: 6, regret_on: 200, regret_off: 400 },
      { sim_day: 7, regret_on: 300, regret_off: 500 },
    ],
  })
  renderPage(<Demo />, { path: '/demo?step=9' })
  expect(await screen.findByText(/Live from \/curve, days 6–10 \(2 days with both runs\)/)).toBeTruthy()
  expect(screen.queryByText(EMPTY_NOTE)).toBeNull()
})

test('day 2 lists the proposals that cite a lesson', async () => {
  mockApi({
    ...empty,
    'GET /api/inventory/proposals?status=auto': [
      {
        proposal_id: 'P-1', run_id: 'R', batch_id: 'B-MILK-001', sku: 'MILK', current_price: 60, list_price: 60,
        price: 48, floor_price: 30, agent: 'shelf_price', action: 'markdown', items: [], bundle_price: null,
        rationale: '', lesson_ids: ['L-1'], status: 'auto', sim_day: 2, sim_hour: 9, created_at: '',
      },
    ],
  })
  renderPage(<Demo />, { path: '/demo?step=8' })
  expect(await screen.findByText(/1 proposal cites a lesson/)).toBeTruthy()
  expect(screen.getByText('Lesson 1').closest('a')?.getAttribute('href')).toBe('/lessons?show=L-1')
})

test('step 5 says the checkpoint batch is not on the shelf instead of asking to load the snapshot again', async () => {
  mockApi({ ...empty, 'GET /api/simulator/labels': [{ batch_id: 'B-BREAD-009', sku: 'BREAD-WHT', price: 40 }] })
  renderPage(<Demo />, { path: '/demo?step=5' })
  expect(await screen.findByText(/B-MILK-001 is not on today.s shelf/)).toBeTruthy()
  expect(screen.queryByText(EMPTY_NOTE)).toBeNull()
})
