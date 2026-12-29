import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../api'

/** How many of each product. */
export type Basket = Record<string, number>

export function setCount(basket: Basket, sku: string, count: number): Basket {
  const { [sku]: _, ...rest } = basket
  return count > 0 ? { ...rest, [sku]: count } : rest
}

export function readBasket(text: string | null): Basket {
  try {
    const found: unknown = JSON.parse(text ?? '{}')
    if (typeof found !== 'object' || found === null) return {}
    return Object.fromEntries(Object.entries(found).filter(([, count]) => Number.isInteger(count) && count > 0))
  } catch {
    return {}
  }
}

/** A basket that survives a reload. Each account on this computer has its own. */
export function useBasket(name: string) {
  const [basket, setBasket] = useState(() => readBasket(localStorage.getItem(name)))
  useEffect(() => localStorage.setItem(name, JSON.stringify(basket)), [name, basket])
  const set = useCallback((sku: string, count: number) => setBasket((old) => setCount(old, sku, count)), [])
  const clear = useCallback(() => setBasket({}), [])
  return { basket, set, clear }
}

/**
 * One id per order. If the answer got lost, sending the same lines again must not buy them twice, so the id
 * stays the same until the server has given a clear answer.
 */
export function useOrderId() {
  const kept = useRef<{ lines: string; id: string }>(undefined)
  return useCallback(async <T,>(lines: unknown, send: (id: string) => Promise<T>): Promise<T> => {
    const text = JSON.stringify(lines)
    if (kept.current?.lines !== text) kept.current = { lines: text, id: crypto.randomUUID() }
    try {
      const answer = await send(kept.current.id)
      kept.current = undefined
      return answer
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) kept.current = undefined
      throw error
    }
  }, [])
}
