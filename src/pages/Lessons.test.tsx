// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { Lesson } from '../api'
import { mockApi, renderPage } from '../test/render'
import { Lessons } from './Lessons'

const lesson = (change: Partial<Lesson>): Lesson => ({
  lesson_id: 'L-1', situation: 'dairy | 6-12h to expiry | rain | event=none | payday=no',
  advice: 'When milk has 6-12 h left on a rainy day, mark it down 30%.', suggested_discount: 0.3, category: 'dairy',
  evidence: '', alpha: 3, beta: 1, status: 'active', times_used: 2, ...change,
})
const LESSONS = [lesson({}), lesson({ lesson_id: 'L-2', status: 'candidate', suggested_discount: 0.4, times_used: 0 })]

test('lists lessons with their status and retires one', async () => {
  const fetchMock = mockApi({
    'GET /api/memory/lessons': LESSONS,
    'PATCH /api/memory/lessons/L-1': (init: RequestInit | undefined) =>
      lesson({ status: JSON.parse(String(init?.body)).status }),
  })
  const { container } = renderPage(<Lessons />)
  expect(await screen.findByText('30% off')).toBeTruthy()
  expect(screen.getByText('40% off')).toBeTruthy()
  expect(screen.getByText('75% sure, used 2 times')).toBeTruthy()

  const card = container.querySelector('#lesson-L-1') as HTMLElement
  fireEvent.click(within(card).getByRole('button', { name: 'Retire' }))
  await waitFor(() => {
    const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')
    expect(call?.[0]).toBe('/api/memory/lessons/L-1')
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({ status: 'retired' })
  })
})

test('a link from another page outlines the lesson it names', async () => {
  mockApi({ 'GET /api/memory/lessons': LESSONS })
  const { container } = renderPage(<Lessons />, { path: '/lessons?show=L-2' })
  await screen.findByText('40% off')
  expect(container.querySelector('#lesson-L-2')?.getAttribute('data-found')).toBe('true')
  expect(container.querySelector('#lesson-L-1')?.getAttribute('data-found')).toBe('false')
})
