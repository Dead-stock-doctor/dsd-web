// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { mockApi, renderPage } from '../test/render'
import LearningCurve from './LearningCurve'

test('compares learning on and off over the days that have both', async () => {
  mockApi({
    'GET /api/learning/curve': [
      { sim_day: 1, regret_on: 1000, regret_off: 1000 },
      { sim_day: 2, regret_on: 500, regret_off: 1000 },
      { sim_day: 3, regret_on: 300, regret_off: null },
    ],
  })
  renderPage(<LearningCurve />)
  expect(await screen.findByText('25.0% lower')).toBeTruthy() // 750 against 1000 on days 1 and 2
  expect(screen.getByText('Average with learning on, 2 days')).toBeTruthy()
  expect(screen.getByRole('heading', { name: /Day 3 was the best day/ })).toBeTruthy()
  expect(screen.getByText('₹300')).toBeTruthy() // the table has every number
})

test('asks for a run when there is no data', async () => {
  mockApi({ 'GET /api/learning/curve': [] })
  renderPage(<LearningCurve />)
  expect(await screen.findByText('No results yet')).toBeTruthy()
})

test('links the post-mortems and experiments pages, which are not in the top bar', async () => {
  mockApi({ 'GET /api/learning/curve': [] })
  renderPage(<LearningCurve />)
  expect((await screen.findByText(/Post-mortems: what went wrong/)).closest('a')?.getAttribute('href')).toBe('/post-mortems')
  expect(screen.getByText(/Experiments: learning on against off/).closest('a')?.getAttribute('href')).toBe('/experiments')
})

test('says the curve comes from a simulated store, with its seed and recording date (D65)', async () => {
  mockApi({
    'GET /api/learning/curve': [{ sim_day: 1, regret_on: 500, regret_off: 1000 }],
    'GET /api/learning/about': { seed: 42, recorded_at: '2026-12-30T11:00:00Z' },
  })
  renderPage(<LearningCurve />)
  expect(await screen.findByText('Simulated store, seed 42, recorded 30 Dec 2026')).toBeTruthy()
})
