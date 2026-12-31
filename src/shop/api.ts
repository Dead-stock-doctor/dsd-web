/** The storefront service: the shop, the business portal, and the managers' side of both. */
import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { request } from '../api'

export type ShopItem = {
  sku: string
  name: string
  category: string
  price: number
  list_price: number
  units: number
  is_last_day: boolean
  is_top_pick: boolean
}

/** One unit of food close to its date, at a price that counts only with this basket. */
export type AddOn = {
  sku: string
  name: string
  category: string
  price: number
  usual_price: number
  goes_with: string
}

export type OrderItem = {
  sku: string
  name: string
  units: number
  /** Asked for, but sold to somebody else a moment earlier. */
  missing: number
  pack_size: number | null
  total: number
}

export type Order = {
  id: string
  code: string
  kind: 'shop' | 'business'
  email: string
  name: string | null
  slot: Slot | null
  status: 'placing' | 'placed' | 'failed' | 'collected'
  created_at: string
  items: OrderItem[]
  total: number
}

export type Slot = 'morning' | 'night'

/** `slot` is null while ordering is closed. */
export type OrderWindow = {
  slot: Slot | null
  closes_at: string | null
  next_slot: Slot
  next_opens_at: string
  is_demo: boolean
}

export type PackItem = {
  sku: string
  name: string
  category: string
  pack_size: number
  pack_price: number
  unit_price: number
  packs: number
}

export type Deal = {
  id: string
  sku: string
  name: string
  pack_size: number
  packs: number
  pack_price: number
  asking: number
  status: 'open' | 'final' | 'agreed' | 'ordered'
  offers_left: number
  messages: { from: 'store' | 'buyer'; text: string }[]
  /** agent: the B2B agent offered it to this business tonight (D70) */
  origin?: 'buyer' | 'agent'
  pitch?: string | null
}

/** What became of one of the B2B agent's offers (D72). `discount` is a fraction of the pack price. */
export type AgentDeal = {
  id: string
  business: string
  business_type: string
  sku: string
  name: string
  category: string | null
  packs: number
  pack_price: number
  price: number
  discount: number
  rounds: number
  outcome: 'taken' | 'bargained' | 'no_deal' | 'ignored' | 'open'
  ordered: boolean
  recovered: number
  slot_id: string
  created_at: string
}

export type AgentDeals = {
  summary: {
    offers: number
    taken: number
    bargained: number
    no_deal: number
    ignored: number
    open: number
    recovered: number
    average_discount: number | null
  }
  offers: AgentDeal[]
}

export type Requirements = {
  ids: Record<string, string>
  proofs: Record<string, string>
  types: { id: string; label: string; proofs: string[] }[]
}

export type Business = {
  name: string
  type: string
  status: 'waiting' | 'approved' | 'rejected'
  note: string | null
  submitted_at: string
}

export type Check = { label: string; status: 'ok' | 'warn' | 'fail'; detail: string }

export type BusinessReview = Business & {
  id: string
  email: string
  contact: string
  phone: string
  type_label: string
  id_label: string
  proof_label: string
  recommendation: 'approve' | 'check' | 'reject'
  summary: string
  checks: Check[]
  documents: { id: string; kind: 'identity' | 'registration' }[]
  decided_by: string | null
}

export type ShopLine = { sku: string; units: number; price: number }
export type PackLine = { sku: string; packs: number; pack_price: number; deal_id?: string }

const at = (path: string) => `/storefront${path}`
const post = (body?: unknown, timeoutMs?: number) => ({ method: 'POST', body, timeoutMs })
const id = encodeURIComponent

export const shopApi = {
  order: (orderId: string, lines: ShopLine[], addOn: Pick<AddOn, 'sku' | 'price'> | null) =>
    request<Order>(at('/shop/orders'), post({ id: orderId, lines, add_on: addOn }, 30_000)),
  orderPacks: (orderId: string, lines: PackLine[]) =>
    request<Order>(at('/business/orders'), post({ id: orderId, lines }, 30_000)),
  /** The KYC agent reads both documents before this answers. */
  register: (form: FormData) => request<Business>(at('/business/profile'), post(form, 90_000)),
  startDeal: (sku: string, packs: number) => request<Deal>(at('/business/deals'), post({ sku, packs })),
  offer: (dealId: string, price: number, text: string) =>
    request<Deal>(at(`/business/deals/${id(dealId)}/offers`), post({ price, text }, 20_000)),
  acceptDeal: (dealId: string) => request<Deal>(at(`/business/deals/${id(dealId)}/accept`), post()),
  decide: (businessId: string, approve: boolean, note: string) =>
    request<BusinessReview>(at(`/manage/businesses/${id(businessId)}/decision`), post({ approve, note })),
  openWindow: (slot: Slot | null) => request<OrderWindow>(at('/manage/window'), { method: 'PUT', body: { slot } }),
  handOver: (orderId: string) => request<Order>(at(`/manage/orders/${id(orderId)}/collected`), post()),
}

export const documentUrl = (documentId: string) => `/api${at(`/manage/documents/${id(documentId)}`)}`

const get = <T,>(path: string) => () => request<T>(at(path))
const LIVE_MS = 10_000

export const shopQueries = {
  catalogue: queryOptions({ queryKey: ['shop', 'catalogue'], queryFn: get<ShopItem[]>('/shop/catalogue'), refetchInterval: LIVE_MS }),
  /** `taken` is the extra already added, so a later answer does not swap it for another. */
  addOn: (lines: { sku: string; units: number }[], taken: string | null) =>
    queryOptions({
      queryKey: ['shop', 'add-on', lines, taken],
      queryFn: () => request<AddOn | null>(at('/shop/add-on'), post({ lines, prefer: taken })),
      enabled: lines.length > 0,
      placeholderData: keepPreviousData,
      refetchInterval: LIVE_MS,
    }),
  orders: queryOptions({ queryKey: ['shop', 'orders'], queryFn: get<Order[]>('/shop/orders'), refetchInterval: LIVE_MS }),
  requirements: queryOptions({ queryKey: ['business', 'requirements'], queryFn: get<Requirements>('/business/requirements'), staleTime: Infinity }),
  profile: queryOptions({ queryKey: ['business', 'profile'], queryFn: get<Business | null>('/business/profile'), refetchInterval: LIVE_MS }),
  window: queryOptions({ queryKey: ['business', 'window'], queryFn: get<OrderWindow>('/business/window'), refetchInterval: LIVE_MS }),
  packs: queryOptions({ queryKey: ['business', 'packs'], queryFn: get<PackItem[]>('/business/catalogue'), refetchInterval: LIVE_MS }),
  deals: queryOptions({ queryKey: ['business', 'deals'], queryFn: get<Deal[]>('/business/deals'), refetchInterval: LIVE_MS }),
  /** Asks the B2B agent once per ordering window (keyed by when it closes, so a reopened demo window asks again);
   *  its offers then come back with the deals. */
  offers: (windowKey: string) =>
    queryOptions({ queryKey: ['business', 'offers', windowKey], queryFn: get<Deal[]>('/business/offers'), staleTime: Infinity }),
  packOrders: queryOptions({ queryKey: ['business', 'orders'], queryFn: get<Order[]>('/business/orders'), refetchInterval: LIVE_MS }),
  allOrders: queryOptions({ queryKey: ['manage', 'orders'], queryFn: get<Order[]>('/manage/orders'), refetchInterval: LIVE_MS }),
  agentDeals: queryOptions({ queryKey: ['manage', 'agent-deals'], queryFn: get<AgentDeals>('/manage/agent-deals'), refetchInterval: LIVE_MS }),
  businesses: queryOptions({ queryKey: ['manage', 'businesses'], queryFn: get<BusinessReview[]>('/manage/businesses'), refetchInterval: LIVE_MS }),
}
