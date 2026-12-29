// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { CurvePoint, PostMortem } from '../api'
import { mockApi, renderPage } from '../test/render'
import PostMortems from './PostMortems'

const CURVE: CurvePoint[] = [
  { sim_day: 1, regret_on: 900, regret_off: 1000 },
  { sim_day: 2, regret_on: 400, regret_off: 950 },
]

const night = (day: number, change: Partial<PostMortem> = {}): PostMortem => ({
  sim_day: day, learning_on: true, regret_on: day === 2 ? 400 : 900, regret_off: day === 2 ? 950 : 1000,
  batches: 12, critic: 'rules',
  worst_batches: [
    { batch_id: `B-MILK-00${day}`, category: 'dairy', bucket: '6-12', actual: 720, best: 1512, regret: 792, best_arm: 0.3, chosen_arm: 0 },
    { batch_id: 'B-BREAD-001', category: 'bakery', bucket: '0-6', actual: 300, best: 500, regret: 200, best_arm: 0.4, chosen_arm: null },
  ],
  lessons: [
    { lesson_id: 'L-1', outcome: 'created', situation: 'dairy | 6-12h to expiry | rain | event=none | payday=no',
      advice: 'When milk has 6-12 h left on a rainy day, mark it down 30%.', suggested_discount: 0.3, status: 'candidate' },
    { lesson_id: 'L-gone', outcome: 'merged', situation: null, advice: null, suggested_discount: null, status: null },
  ],
  ...change,
})

test('shows the latest night, its worst batches and its lessons, each linking to the Lessons page', async () => {
  mockApi({ 'GET /api/learning/curve': CURVE, 'GET /api/learning/postmortems/2': night(2) })
  renderPage(<PostMortems />)
  expect(await screen.findByText('B-MILK-002')).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Day 2' })).toBeTruthy()
  expect(screen.getByText('B-BREAD-001')).toBeTruthy()
  expect(screen.getByText('₹950')).toBeTruthy() // regret with learning off, in the headline
  expect(screen.getByText('The rule-based critic reviewed the night.')).toBeTruthy()
  expect(screen.getByText(/mark it down 30%/)).toBeTruthy()
  expect(screen.getByText('This lesson is no longer in memory.')).toBeTruthy()

  const [first] = screen.getAllByRole('link', { name: 'Open in Lessons' })
  expect(first.getAttribute('href')).toBe('/lessons?show=L-1')
  fireEvent.click(first)
  await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/lessons?show=L-1'))
})

test('the day picker loads the night before', async () => {
  const api = mockApi({
    'GET /api/learning/curve': CURVE,
    'GET /api/learning/postmortems/2': night(2),
    'GET /api/learning/postmortems/1': night(1, { learning_on: false, critic: null, lessons: [] }),
  })
  renderPage(<PostMortems />)
  await screen.findByText('B-MILK-002')
  const next = screen.getByRole('button', { name: 'Next day' }) as HTMLButtonElement
  expect(next.disabled || next.getAttribute('aria-disabled') === 'true').toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Previous day' }))
  expect(await screen.findByText('B-MILK-001')).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Day 1' })).toBeTruthy()
  expect(screen.getByText('Learning was off: no critic ran.')).toBeTruthy()
  expect(screen.getByTestId('where').textContent).toBe('/?day=1')
  expect(api.mock.calls.map(([url]) => url)).toContain('/api/learning/postmortems/1')
})

test('a day without a finished night says so', async () => {
  mockApi({ 'GET /api/learning/curve': [{ sim_day: 3, regret_on: 1, regret_off: null }] })
  renderPage(<PostMortems />)
  expect(await screen.findByText('Day 3 has no finished night yet.')).toBeTruthy()
})
