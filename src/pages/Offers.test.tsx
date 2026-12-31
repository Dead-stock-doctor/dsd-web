// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { mockApi, renderPage } from '../test/render'
import { Offers } from './Offers'

function api(safety?: unknown) {
  return mockApi({
    'GET /api/orchestrator/offers?status=all': [],
    'GET /api/inventory/proposals?status=auto': [],
    'GET /api/inventory/batches': [],
    ...(safety === undefined ? {} : { 'GET /api/b2b_agent/safety': safety }),
  })
}

test('says Prompt Shields is off when it is not configured', async () => {
  api({ prompt_shields: 'off' })
  renderPage(<Offers />)
  expect(await screen.findByText('Prompt Shields: off in this demo build (no key)')).toBeTruthy()
})

test('says Prompt Shields is on when it is configured', async () => {
  api({ prompt_shields: 'on' })
  renderPage(<Offers />)
  expect(await screen.findByText('Prompt Shields: on')).toBeTruthy()
})

test('says unknown when the b2b agent is not running (no stretch profile)', async () => {
  api()
  renderPage(<Offers />)
  expect(await screen.findByText('Prompt Shields: unknown (B2B agent not running)')).toBeTruthy()
})
