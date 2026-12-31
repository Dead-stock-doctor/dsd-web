/** Typed access to the services. Shapes mirror contracts/dsd_contracts. */

export type Proposal = {
  proposal_id: string
  run_id: string
  batch_id: string
  sku: string
  current_price: number
  list_price: number
  price: number | null
  floor_price: number
  /** Below it an override sells at a loss and needs confirming (D64). */
  unit_cost?: number | null
  agent: string
  action: string
  items: string[]
  bundle_price: number | null
  rationale: string
  lesson_ids: string[]
  status: 'pending' | 'approved' | 'overridden' | 'auto'
  sim_day: number
  sim_hour: number
  created_at: string
}

export type Label = { batch_id: string; price: number; updated_at: string }

export type Batch = {
  batch_id: string
  sku: string
  name: string
  category: string
  units: number
  list_price: number
  price: number
  /** What the store paid per unit; the What-if page's margin uses it. */
  unit_cost?: number
  hours_to_expiry: number
  status: 'active' | 'sold_out' | 'expired'
}

/** A loyalty offer or a bulk deal for a café, as the orchestrator tracks it. */
export type Offer = {
  proposal_id: string
  batch_id: string
  kind: 'offer' | 'b2b_deal'
  price: number
  status: 'open' | 'accepted' | 'declined' | 'revoked'
  rationale: string
  reply: string | null
  sim_day: number
  sim_hour: number
  units_sold: number
  revenue: number
}

export type LessonStatus = 'candidate' | 'active' | 'pinned' | 'retired'

export type Lesson = {
  lesson_id: string
  situation: string
  advice: string
  /** A fraction; null when the lesson is not about a discount. */
  suggested_discount: number | null
  category: string | null
  evidence: string
  alpha: number
  beta: number
  status: LessonStatus
  times_used: number
}

export type CurvePoint = { sim_day: number; regret_on: number | null; regret_off: number | null }

/** One of a night's worst batches (D58). Arms are fractions; `chosen_arm` is null with no shelf markdown. */
export type PostMortemBatch = {
  batch_id: string
  category: string
  bucket: string
  actual: number
  best: number
  regret: number
  best_arm: number
  chosen_arm: number | null
}

/** A lesson the critic wrote or confirmed that night. Details are null once memory no longer has it. */
export type PostMortemLesson = {
  lesson_id: string
  outcome: 'created' | 'merged'
  situation: string | null
  advice: string | null
  suggested_discount: number | null
  status: LessonStatus | null
}

export type PostMortem = {
  sim_day: number
  learning_on: boolean
  regret_on: number | null
  regret_off: number | null
  batches: number
  critic: 'llm' | 'rules' | 'none' | null
  worst_batches: PostMortemBatch[]
  lessons: PostMortemLesson[]
}

/** The finished nights of one learning mode. */
/** One simulated day's money for one learning mode (D66). */
export type DailyReport = {
  sim_day: number
  learning_on: boolean
  batches: number
  revenue: number
  cost_of_goods: number
  gross_margin: number
  markdown_spend: number
  units_sold: number
  units_wasted: number
  waste_value: number
  baseline_revenue: number | null
  recovered_vs_baseline: number | null
  full_sales: boolean
}

/** One decided price (D66). */
export type ApprovalRow = {
  proposal_id: string
  batch_id: string
  sku: string
  agent: string
  action: string
  tier: 'auto' | 'manager'
  proposed_price: number | null
  final_price: number | null
  override: boolean
  approved_by: string | null
  sim_day: number
  sim_hour: number
  lesson_ids: string[]
}

export type ApprovalFilters = { day?: number; agent?: string; tier?: string; approver?: string }

/** What the curve was recorded from (D65). */
export type LearningAbout = { seed: number; recorded_at: string | null }

export type LearningRun = {
  learning_on: boolean
  first_day: number
  last_day: number
  days: number
  total_regret: number
  mean_regret: number
}

/** What-if (D67). Every number is a simulation: replayed with the same shoppers, or recorded in a simulated run. */
export type ScenarioChannel = 'shelf' | 'offer'

export type ScenarioAction = {
  batch_id?: string | null
  category?: string | null
  /** A fraction of list price. */
  discount: number
  from_hour?: number | null
  channel?: ScenarioChannel
}

export type ScenarioRequest = { sim_day: number; actions: ScenarioAction[]; real_offers?: boolean }

/** Units left at close are wasted when the batch expires before the store opens again, else carried over. */
export type ScenarioOutcome = {
  units_sold: number
  revenue: number
  units_left: number
  units_wasted: number
  units_carried: number
}

export type ScenarioBatch = {
  batch_id: string
  sku: string
  category: string
  list_price: number
  price: number
  discount: number
  channel: ScenarioChannel
  from_hour: number | null
  units_open: number
  simulated: ScenarioOutcome
  actual: ScenarioOutcome
}

export type ScenarioResponse = { sim_day: number; simulated: true; batches: ScenarioBatch[] }

/** A batch's recorded result on the day it finished, in one learning mode. */
export type OutcomeView = {
  learning_on: boolean
  sim_day: number
  batch_id: string
  category: string
  revenue: number
  units_sold: number
  units_wasted: number
  actions: { agent: string; action: string; discount: number | null; price: number | null; sim_hour: number }[]
}

export type WhatIfPresetName = 'never_discount' | 'thirty_at_14' | 'learning_off' | 'actual'
export type WhatIfAction = 'discount' | 'bundle' | 'offer'

export type WhatIfScenario = {
  sim_day: number
  batch_id: string | null
  category: string | null
  hour: number
  action: WhatIfAction
  discount: number
}

/** The question read as one preset or one scenario, checked by code; nothing runs until it is confirmed. */
export type WhatIfParse = {
  out_of_scope: boolean
  message: string | null
  reason: string | null
  preset: { preset: WhatIfPresetName; sim_day: number } | null
  scenario: WhatIfScenario | null
}

/** `signed_in` is false for the demo user, when sign-in is off. */
export type StaffRole = 'manager' | 'viewer'
export type Role = StaffRole | 'customer' | 'business'
export type User = { email: string; role: Role; signed_in: boolean }

/** Who a new account is for. Only staff ever see the dashboard. */
export type AccountKind = 'customer' | 'business' | 'staff'

export type Account = { id: string; email: string; role: User['role']; created_at: string }

/** What sign-in offers. `first`: nobody has an account yet, so the next one becomes the manager. */
export type SignInOptions = { accounts: boolean; google: boolean; first: boolean }

export const LOGIN_URL = '/api/auth/login'

export const SESSION_ENDED = 'dsd:session-ended'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Init = { method?: string; body?: unknown; headers?: Record<string, string>; timeoutMs?: number }

/** Sends `body` as JSON, or as it is when it is a form with files. */
export async function request<T>(path: string, init: Init = {}): Promise<T> {
  const headers: Record<string, string> = { ...init.headers }
  const isForm = init.body instanceof FormData
  if (init.body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body instanceof FormData ? init.body : init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(init.timeoutMs ?? 10_000),
    })
  } catch {
    throw new ApiError(0, 'The server did not answer.')
  }
  if (!response.ok) {
    if (response.status === 401) window.dispatchEvent(new Event(SESSION_ENDED))
    const detail = await response.json().then(
      (body: { detail?: unknown }) => body.detail,
      () => undefined,
    )
    throw new ApiError(
      response.status,
      typeof detail === 'string' ? detail : `The server answered ${response.status}.`,
    )
  }
  return (response.status === 204 ? undefined : await response.json()) as T
}

export const api = {
  me: () => request<User>('/auth/me'),
  signIn: (email: string, password: string) =>
    request<User>('/auth/password', { method: 'POST', body: { email, password } }),
  signUp: (email: string, password: string, kind: AccountKind) =>
    request<User>('/auth/signup', { method: 'POST', body: { email, password, kind } }),
  signInOptions: () => request<SignInOptions>('/auth/options'),
  accounts: () => request<Account[]>('/auth/accounts'),
  setRole: (id: string, role: StaffRole) =>
    request<Account>(`/auth/accounts/${encodeURIComponent(id)}`, { method: 'PATCH', body: { role } }),
  removeAccount: (id: string) => request<void>(`/auth/accounts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  signOut: () => request<void>('/auth/logout', { method: 'POST' }),
  pendingProposals: () => request<Proposal[]>('/inventory/proposals?status=pending'),
  autoProposals: () => request<Proposal[]>('/inventory/proposals?status=auto'),
  /** Every price a manager settled, as proposed or changed. */
  managerProposals: async () =>
    (
      await Promise.all([
        request<Proposal[]>('/inventory/proposals?status=approved'),
        request<Proposal[]>('/inventory/proposals?status=overridden'),
      ])
    ).flat(),
  /** `confirm` approves an override below unit cost; below the floor the server refuses (D64). */
  approve: (proposalId: string, overridePrice?: number, confirm = false) =>
    request<Proposal>(`/inventory/proposals/${encodeURIComponent(proposalId)}/approve`, {
      method: 'POST',
      body: overridePrice === undefined ? {} : confirm ? { price: overridePrice, confirm: true } : { price: overridePrice },
    }),
  batches: () => request<Batch[]>('/inventory/batches'),
  /** `key` names this delivery, so sending it twice brings it once. */
  restock: (sku: string, units: number, key: string) =>
    request<Batch>(`/inventory/stock/${encodeURIComponent(sku)}/restock`, {
      method: 'POST', body: { units }, headers: { 'Idempotency-Key': key },
    }),
  labels: () => request<Label[]>('/simulator/labels'),
  lessons: () => request<Lesson[]>('/memory/lessons'),
  setLessonStatus: (id: string, status: LessonStatus) =>
    request<Lesson>(`/memory/lessons/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { status },
    }),
  offers: () => request<Offer[]>('/orchestrator/offers?status=all'),
  /** Prompt Shields on café replies. 'unknown' when the b2b agent (a stretch service) does not answer. */
  promptShields: () =>
    request<{ prompt_shields: 'on' | 'off' }>('/b2b_agent/safety').then(
      (r) => r.prompt_shields as 'on' | 'off' | 'unknown',
      () => 'unknown' as const,
    ),
  curve: () => request<CurvePoint[]>('/learning/curve'),
  runs: () => request<LearningRun[]>('/learning/runs'),
  about: () => request<LearningAbout>('/learning/about'),
  dailyReport: () => request<DailyReport[]>('/learning/reports/daily'),
  approvals: (filters: ApprovalFilters) => {
    const query = new URLSearchParams(
      Object.entries(filters).flatMap(([key, value]) => (value === undefined || value === '' ? [] : [[key, String(value)]])),
    ).toString()
    return request<ApprovalRow[]>(`/inventory/reports/approvals${query ? `?${query}` : ''}`)
  },
  postMortem: (day: number, learning?: boolean) =>
    request<PostMortem>(`/learning/postmortems/${day}${learning === undefined ? '' : `?learning=${learning}`}`),
  outcomes: (day: number, learning: boolean) =>
    request<OutcomeView[]>(`/learning/outcomes?sim_day=${day}&learning=${learning}`),
  /** Read-only: the simulator replays the day and changes nothing. */
  scenario: (body: ScenarioRequest) =>
    request<ScenarioResponse>('/simulator/scenario', { method: 'POST', body, timeoutMs: 30_000 }),
  parseWhatIf: (question: string) =>
    request<WhatIfParse>('/learning/whatif/parse', { method: 'POST', body: { question }, timeoutMs: 40_000 }),
}
