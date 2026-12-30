import { QueryClient, notifyManager, queryOptions } from '@tanstack/react-query'
import { ApiError, api, type ApprovalFilters, type User } from './api'

const DEMO: User = { email: 'demo@localhost', role: 'manager', signed_in: false }

/** Auth is a stretch service, so `npm run dev` works without it. The built app never does this. */
async function loadUser(): Promise<User> {
  try {
    return await api.me()
  } catch (error) {
    const isDown = error instanceof ApiError && (error.status === 0 || error.status >= 500)
    if (import.meta.env.DEV && isDown) return DEMO
    throw error
  }
}

const SLOW_MS = 15_000
const FAST_MS = 5_000

export const queries = {
  me: queryOptions({ queryKey: ['me'], queryFn: loadUser, staleTime: 60_000, retry: false }),
  signInOptions: queryOptions({ queryKey: ['signInOptions'], queryFn: api.signInOptions, retry: false }),
  accounts: queryOptions({ queryKey: ['accounts'], queryFn: api.accounts, refetchInterval: SLOW_MS }),
  proposals: queryOptions({ queryKey: ['proposals'], queryFn: api.pendingProposals, refetchInterval: FAST_MS }),
  automatic: queryOptions({ queryKey: ['automatic'], queryFn: api.autoProposals, refetchInterval: FAST_MS }),
  // Approving a price here refreshes everything at once, so this only has to catch other managers.
  managed: queryOptions({ queryKey: ['managed'], queryFn: api.managerProposals, refetchInterval: SLOW_MS }),
  labels: queryOptions({ queryKey: ['labels'], queryFn: api.labels, refetchInterval: FAST_MS }),
  batches: queryOptions({ queryKey: ['batches'], queryFn: api.batches, refetchInterval: FAST_MS }),
  lessons: queryOptions({ queryKey: ['lessons'], queryFn: api.lessons, refetchInterval: SLOW_MS }),
  offers: queryOptions({ queryKey: ['offers'], queryFn: api.offers, refetchInterval: FAST_MS }),
  promptShields: queryOptions({ queryKey: ['promptShields'], queryFn: api.promptShields, refetchInterval: SLOW_MS }),
  curve: queryOptions({ queryKey: ['curve'], queryFn: api.curve, refetchInterval: SLOW_MS }),
  runs: queryOptions({ queryKey: ['runs'], queryFn: api.runs, refetchInterval: SLOW_MS }),
  about: queryOptions({ queryKey: ['about'], queryFn: api.about, refetchInterval: SLOW_MS }),
  dailyReport: queryOptions({ queryKey: ['dailyReport'], queryFn: api.dailyReport, refetchInterval: SLOW_MS }),
  approvals: (filters: ApprovalFilters) =>
    queryOptions({ queryKey: ['approvals', filters], queryFn: () => api.approvals(filters), refetchInterval: SLOW_MS }),
  postMortem: (day: number, learning?: boolean) =>
    queryOptions({
      queryKey: ['postMortem', day, learning ?? null],
      queryFn: () => api.postMortem(day, learning),
      refetchInterval: SLOW_MS,
      retry: false, // a day with no finished night answers 404
    }),
}

/** Recorded results never change once a day is closed, so these are not polled. */
export const outcomesQuery = (day: number, learning: boolean) =>
  queryOptions({ queryKey: ['outcomes', day, learning], queryFn: () => api.outcomes(day, learning), staleTime: 60_000 })

export const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } })

/** Fetches every page's data ahead, so a page slides in complete. Does nothing for a signed-out visitor. */
export async function warmData() {
  await queryClient.prefetchQuery(queries.me)
  const role = queryClient.getQueryData(queries.me.queryKey)?.role
  if (role !== 'manager' && role !== 'viewer') return // the dashboard's data is for staff
  const { proposals, automatic, managed, labels, batches, lessons, offers, curve } = queries
  await Promise.all([
    queryClient.prefetchQuery(proposals),
    queryClient.prefetchQuery(automatic),
    queryClient.prefetchQuery(managed),
    queryClient.prefetchQuery(labels),
    queryClient.prefetchQuery(batches),
    queryClient.prefetchQuery(lessons),
    queryClient.prefetchQuery(offers),
    queryClient.prefetchQuery(curve),
  ])
}

function isSliding() {
  try {
    return document.documentElement.matches(':active-view-transition')
  } catch {
    return false // The browser has no page transitions.
  }
}

// Fresh data that arrives during a page slide waits for it to end: drawing a table then would drop frames.
notifyManager.setScheduler(function schedule(flush) {
  setTimeout(() => (isSliding() ? schedule(flush) : flush()), isSliding() ? 50 : 0)
})
