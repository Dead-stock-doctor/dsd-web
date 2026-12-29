// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { CurvePoint, LearningRun } from '../api'
import { mockApi, renderPage } from '../test/render'
import Experiments from './Experiments'

const CURVE: CurvePoint[] = Array.from({ length: 10 }, (_, i) => ({
  sim_day: i + 1, regret_on: i < 5 ? 1000 : 600, regret_off: 1000,
}))
const RUNS: LearningRun[] = [
  { learning_on: false, first_day: 1, last_day: 10, days: 10, total_regret: 10000, mean_regret: 1000 },
  { learning_on: true, first_day: 1, last_day: 10, days: 10, total_regret: 8000, mean_regret: 800 },
]

test('lists the runs and reports days 6 to 10, on against off', async () => {
  mockApi({ 'GET /api/learning/curve': CURVE, 'GET /api/learning/runs': RUNS })
  renderPage(<Experiments />)
  expect(await screen.findByText('Runs', { selector: 'h2' })).toBeTruthy()
  expect(screen.getByText('On')).toBeTruthy()
  expect(screen.getByText('Off')).toBeTruthy()
  expect(screen.getAllByText('1 to 10')).toHaveLength(2)
  expect(screen.getByText('₹800')).toBeTruthy()
  expect(screen.getByText('20.0% lower with learning')).toBeTruthy() // the whole run comes first in the headline
  expect(screen.getByText('Whole run (one run)')).toBeTruthy()
  expect(screen.getByText(/Whole run \(10 days with both\): on ₹800, off ₹1,000/)).toBeTruthy()
  expect(screen.getByText(/single run/)).toBeTruthy()
  expect(screen.getByText('40.0% lower with learning')).toBeTruthy() // the headline for days 6 to 10
  expect(screen.getByText(/Days 6 to 10 \(5 days with both\): on ₹600, off ₹1,000/)).toBeTruthy()
  expect(screen.queryByText(/Days 21 to 30/)).toBeNull() // a 10-day run has no such window
})

test('explains how to start when nothing has run', async () => {
  mockApi({ 'GET /api/learning/curve': [], 'GET /api/learning/runs': [] })
  renderPage(<Experiments />)
  expect(await screen.findByText('No experiment yet')).toBeTruthy()
})
