import type { ReactNode } from 'react'
import { AtRisk, Approval, Curve, DayTwo, Guardrails, NightlyLessons, Proposals, Revocation, StartOfDay } from './demoLive'

export { EMPTY_NOTE } from './demoData'

export type DemoStep = {
  title: string
  text: string
  /** The real page to open for this step. */
  link: { href: string; label: string }
  Live: () => ReactNode
}

export const STEPS: DemoStep[] = [
  {
    title: 'Start of day',
    text: 'The simulated shop opens with its batches on the shelves at their labelled prices. Every batch has a list price, a cost and a number of hours left before it expires.',
    link: { href: '/inventory', label: 'Inventory' },
    Live: StartOfDay,
  },
  {
    title: 'The Watchdog flags a batch',
    text: 'The Watchdog counts each batch against the hours it has left and flags the ones that will not sell by expiry at the current price. A flagged batch is handed to the agents.',
    link: { href: '/inventory', label: 'Inventory' },
    Live: AtRisk,
  },
  {
    title: 'Agents propose',
    text: 'The shelf-price agent picks a markdown with Thompson sampling; the bundle, loyalty and café agents propose kits, offers and bulk deals. Agents only propose: none of them can change a price.',
    link: { href: '/today', label: "Today's prices" },
    Live: Proposals,
  },
  {
    title: 'Guardrails decide',
    text: 'Plain code checks every proposal. Small cuts are approved automatically, larger ones go to a manager, a price below the floor is refused, and one below cost needs the manager to confirm it.',
    link: { href: '/today', label: "Today's prices" },
    Live: Guardrails,
  },
  {
    title: 'Manager approval',
    text: 'The manager says yes or types a different price. The shelf label changes straight away.',
    link: { href: '/today', label: "Today's prices" },
    Live: Approval,
  },
  {
    title: 'A sale revokes the offer',
    text: 'When a batch sells out, every open offer and café deal for it is withdrawn at once, so nobody is promised stock the shop no longer has.',
    link: { href: '/offers', label: 'Offers' },
    Live: Revocation,
  },
  {
    title: 'The nightly lesson',
    text: 'Each night the learning service replays the day, measures how much money each price missed (regret) and writes lessons. A manager can pin the ones they trust.',
    link: { href: '/lessons', label: 'Lessons' },
    Live: NightlyLessons,
  },
  {
    title: 'Day 2 improves',
    text: 'The next day the agents look up lessons that match the situation and cite them in their proposals, so the manager can see why a price was chosen.',
    link: { href: '/today', label: "Today's prices" },
    Live: DayTwo,
  },
  {
    title: 'The learning curve',
    text: 'Over ten simulated days the regret with learning on falls below the same days with learning off. The curve page has every day and both lines.',
    link: { href: '/learning-curve', label: 'Learning curve' },
    Live: Curve,
  },
]

/** The step in the address, 1 to 9; anything else is step 1. */
export function stepFrom(value: string | null): number {
  const step = Number(value)
  return Number.isInteger(step) && step >= 1 && step <= STEPS.length ? step : 1
}
