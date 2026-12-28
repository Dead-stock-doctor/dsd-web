import { EXAMPLE } from './decide'

/** One shelf of milk, lived through twice: first at full price all day, then with the agents watching. */
const CARTONS = 40
const BY_AFTERNOON = 12
const AT_FULL_PRICE = 18
export const CUT = 0.3
export const CUT_PRICE = EXAMPLE.list * (1 - CUT)

const paid = CARTONS * EXAMPLE.cost
export const FULL_PRICE_DAY = {
  binned: CARTONS - AT_FULL_PRICE,
  wasted: (CARTONS - AT_FULL_PRICE) * EXAMPLE.cost,
  profit: AT_FULL_PRICE * EXAMPLE.list - paid,
}
export const SAVED_DAY = {
  profit: BY_AFTERNOON * EXAMPLE.list + (CARTONS - BY_AFTERNOON) * CUT_PRICE - paid,
}

type Rgb = [number, number, number]
type Scene = {
  title: string
  text: string
  /** The day's result, shown large. */
  result?: string
  /** 1 is the day at full price, 2 the same day with RotBusters.ai. */
  day: 1 | 2
  isDark?: boolean
  hour: number
  sold: number
  binned: number
  /** How tired the milk looks, 0 to 1. */
  dull: number
  /** The cartons that will not sell in time are outlined. */
  alert: number
  /** The lower price is on the shelf. */
  cut: number
  lesson: number
  ground: Rgb
}

const inr = (value: number) => `₹${Math.abs(value).toLocaleString('en-IN')}`
const MORNING: Rgb = [227, 241, 232]
const AFTERNOON: Rgb = [246, 239, 203]
const CALM = { binned: 0, dull: 0, alert: 0, cut: 0, lesson: 0 }

export const SCENES: Scene[] = [
  {
    ...CALM, day: 1, hour: 8, sold: 0, ground: MORNING,
    title: 'Forty cartons of milk go on the shelf',
    text: `Each one cost the store ${inr(EXAMPLE.cost)} and sells for ${inr(EXAMPLE.list)}. They have to be sold by closing time tonight.`,
  },
  {
    ...CALM, day: 1, hour: 14, sold: BY_AFTERNOON, dull: 0.25, ground: AFTERNOON,
    title: 'By afternoon, sales slow down',
    text: `${BY_AFTERNOON} are sold and ${CARTONS - BY_AFTERNOON} are left, with eight hours to go. Nobody has noticed yet.`,
  },
  {
    ...CALM, day: 1, hour: 19, sold: AT_FULL_PRICE, dull: 0.65, ground: [240, 212, 184],
    title: 'The price never moves',
    text: `Milk that expires tonight still costs ${inr(EXAMPLE.list)}, the same as this morning. Shoppers leave it where it is.`,
  },
  {
    ...CALM, day: 1, hour: 22, sold: AT_FULL_PRICE, binned: FULL_PRICE_DAY.binned, dull: 1, isDark: true, ground: [36, 44, 41],
    title: 'At closing, it is dead stock',
    text: `${FULL_PRICE_DAY.binned} cartons go in the bin. The store paid ${inr(FULL_PRICE_DAY.wasted)} for milk that nobody will drink.`,
    result: `${inr(FULL_PRICE_DAY.profit)} lost on the day`,
  },
  {
    ...CALM, day: 2, hour: 14, sold: BY_AFTERNOON, dull: 0.25, alert: 1, ground: AFTERNOON,
    title: 'Now go back to 2 pm',
    text: `Same shelf, same ${CARTONS - BY_AFTERNOON} cartons. This time the Watchdog is counting, and it warns that most of them will not sell by closing.`,
  },
  {
    ...CALM, day: 2, hour: 15, sold: BY_AFTERNOON, dull: 0.25, cut: 1, ground: MORNING,
    title: 'Agents suggest. Rules decide.',
    text: `The pricing agent asks for ${CUT * 100}% off. That is within the store’s limits, so ${inr(CUT_PRICE)} goes straight on the shelf. A deeper cut would wait for a manager.`,
  },
  {
    ...CALM, day: 2, hour: 19, sold: 31, dull: 0.3, cut: 1, ground: [226, 240, 190],
    title: 'The milk starts to move',
    text: 'Shoppers get a good price on milk they will drink tonight, and the shelf empties while it is still fresh.',
  },
  {
    ...CALM, day: 2, hour: 22, sold: CARTONS, cut: 1, isDark: true, ground: [15, 84, 60],
    title: 'At closing, the bin is empty',
    text: 'All forty cartons are sold. It is the same milk on the same day. Only the timing of the price changed.',
    result: `${inr(SAVED_DAY.profit)} earned on the day`,
  },
  {
    ...CALM, day: 2, hour: 23, sold: CARTONS, cut: 1, lesson: 1, isDark: true, ground: [7, 43, 32],
    title: 'Tomorrow starts smarter',
    text: 'After closing, RotBusters.ai replays the day at other prices. What it learns becomes a lesson that the agents use the next morning.',
  },
]

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const ease = (value: number) => value * value * (3 - 2 * value)
const NUMBERS = ['hour', 'sold', 'binned', 'dull', 'alert', 'cut', 'lesson'] as const

/** The shelf at any point of the story. Whole numbers are the scenes; each one holds before the next begins. */
export function frameAt(position: number) {
  const at = Math.min(SCENES.length - 1, Math.max(0, position))
  const from = SCENES[Math.floor(at)]
  const to = SCENES[Math.min(SCENES.length - 1, Math.floor(at) + 1)]
  const linear = clamp(((at % 1) - 0.2) / 0.6)
  const step = ease(linear)
  const mix = (a: number, b: number, t = step) => a + (b - a) * t
  const numbers = Object.fromEntries(NUMBERS.map((key) => [key, mix(from[key], to[key])])) as Record<
    (typeof NUMBERS)[number],
    number
  >
  // Nothing is thrown away before the shop has closed.
  if (to.binned > from.binned) {
    numbers.hour = mix(from.hour, to.hour, ease(clamp(linear * 2.5)))
    numbers.binned = mix(from.binned, to.binned, ease(clamp((linear - 0.4) / 0.6)))
  }
  return {
    ...numbers,
    left: Math.round(CARTONS - numbers.sold - numbers.binned),
    ground: from.ground.map((channel, i) => Math.round(mix(channel, to.ground[i]))).join(' '),
    scene: Math.round(at),
  }
}

/** How visible a scene's words are. One caption is gone before the next appears, so they never overlap. */
export function captionOpacity(index: number, position: number) {
  const at = Math.min(SCENES.length - 1, Math.max(0, position))
  return clamp((0.5 - Math.abs(at - index)) / 0.16)
}

/** Cartons leave in a scattered order, as shoppers take them: every place on the shelf gets its own turn. */
export const PLACES = Array.from({ length: CARTONS }, (_, i) => {
  const turn = (i * 17) % CARTONS
  return { column: i % 10, row: Math.floor(i / 10), turn, binTurn: turn - AT_FULL_PRICE }
})

export function clock(hour: number) {
  const quarters = Math.round(hour * 4)
  const whole = Math.floor(quarters / 4)
  return `${whole % 12 || 12}:${String((quarters % 4) * 15).padStart(2, '0')} ${whole < 12 ? 'am' : 'pm'}`
}
