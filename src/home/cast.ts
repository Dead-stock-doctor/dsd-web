import { EXAMPLE } from './decide'
import { CUT_PRICE } from './milkDay'

/** Someone walking through the story. Moments are story positions, where whole numbers are the scenes. */
export type Shopper = {
  id: string
  coat: string
  trousers: string
  skin: string
  hair: string
  hasLongHair?: boolean
  /** [moment, place along the shelf]; under 0 and over 640 are out of sight. */
  path: [number, number][]
  /** From here on there is milk in the basket. */
  buysAt?: number
  says?: { text: string; from: number; to: number }
}

const OUT_LEFT = -80
const OUT_RIGHT = 720

export const CAST: Shopper[] = [
  {
    id: 'early', coat: '#e0a32e', trousers: '#2b3a55', skin: '#a86f48', hair: '#2a1a14',
    path: [[0.15, OUT_LEFT], [0.45, 130], [0.6, 130], [0.98, OUT_RIGHT]], buysAt: 0.52,
  },
  {
    id: 'unsure', coat: '#ef5a45', trousers: '#33403a', skin: '#8d5a3a', hair: '#1d1512', hasLongHair: true,
    path: [[1.4, OUT_LEFT], [1.8, 112], [2.2, 112], [2.42, OUT_LEFT]],
    says: { text: `₹${EXAMPLE.list}? No thanks.`, from: 1.8, to: 2.2 },
  },
  {
    id: 'passing', coat: '#2f86d1', trousers: '#4a3b30', skin: '#c68a5e', hair: '#3a2418',
    path: [[1.55, OUT_RIGHT], [1.88, 536], [2.15, 536], [2.42, OUT_RIGHT]],
  },
  {
    id: 'back', coat: '#ef5a45', trousers: '#33403a', skin: '#8d5a3a', hair: '#1d1512', hasLongHair: true,
    path: [[5.35, OUT_LEFT], [5.8, 112], [6.25, 112], [6.75, OUT_RIGHT]], buysAt: 5.85,
    says: { text: `₹${CUT_PRICE}? I'll take it.`, from: 5.82, to: 6.22 },
  },
  {
    id: 'second', coat: '#2f86d1', trousers: '#4a3b30', skin: '#c68a5e', hair: '#3a2418',
    path: [[5.5, OUT_RIGHT], [5.9, 536], [6.35, 536], [6.8, OUT_LEFT]], buysAt: 5.95,
  },
  {
    id: 'last', coat: '#7b4aa0', trousers: '#2b3a55', skin: '#a86f48', hair: '#6b6660', hasLongHair: true,
    path: [[6.35, OUT_LEFT], [6.8, 100], [7.25, 100], [7.6, OUT_LEFT]], buysAt: 6.82,
  },
]

const ease = (value: number) => value * value * (3 - 2 * value)

/** Where a shopper stands and which way they face, or null while they are out of sight. */
export function whereIs({ path }: Shopper, moment: number) {
  const next = path.findIndex(([at]) => at > moment)
  if (next <= 0) return null
  const [fromAt, from] = path[next - 1]
  const [toAt, to] = path[next]
  const x = from + (to - from) * ease((moment - fromAt) / (toAt - fromAt))
  const isWalking = from !== to
  // Standing still, they look at the shelf.
  return { x, isWalking, facing: (isWalking ? to > from : x < 320) ? 1 : -1 }
}
