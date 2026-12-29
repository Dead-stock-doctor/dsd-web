/* eslint-disable react/only-export-components -- a test helper, never hot-reloaded */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { LinkProvider } from '@astryxdesign/core/Link'
import { LayerProvider } from '@astryxdesign/core/Layer'
import { Theme } from '@astryxdesign/core/theme'
import { vi } from 'vitest'
import type { User } from '../api'
import { RouterLink } from '../RouterLink'
import { freshTheme } from '../theme/fresh'
import { UserContext } from '../user'

export const MANAGER: User = { email: 'boss@shop.test', role: 'manager', signed_in: true }

type Reply = unknown | ((init: RequestInit | undefined) => unknown)

/**
 * Answers fetch from a table of `METHOD /api/path` (query string included) to a JSON body, or a function of the
 * request returning one. A missing route answers 404. Returns the mock, to inspect calls.
 */
export function mockApi(routes: Record<string, Reply>) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const key = `${init?.method ?? 'GET'} ${url}`
    if (!(key in routes)) return new Response(JSON.stringify({ detail: `no mock for ${key}` }), { status: 404 })
    const reply = routes[key]
    const body = typeof reply === 'function' ? (reply as (i: RequestInit | undefined) => unknown)(init) : reply
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** The current location, so a test can see where a link went. */
function Where() {
  const { pathname, search } = useLocation()
  return <output data-testid="where">{pathname + search}</output>
}

export function renderPage(page: ReactNode, { path = '/', user = MANAGER }: { path?: string; user?: User } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchInterval: false } } })
  return render(
    <Theme theme={freshTheme} mode="light">
      <LayerProvider>
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={[path]}>
            <LinkProvider component={RouterLink}>
              <UserContext value={user}>
                <Routes>
                  <Route path="*" element={<>{page}<Where /></>} />
                </Routes>
              </UserContext>
            </LinkProvider>
          </MemoryRouter>
        </QueryClientProvider>
      </LayerProvider>
    </Theme>,
  )
}
