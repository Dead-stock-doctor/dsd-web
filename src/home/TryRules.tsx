import { useState } from 'react'
import { CircleCheck, Hand, Minus } from 'lucide-react'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Slider } from '@astryxdesign/core/Slider'
import { percent, rupees } from '../format'
import { BELOW_COST_HOURS, EXAMPLE, MAX_CUT, decide, type Outcome } from './decide'

const TIERS = {
  keep: { icon: Minus, title: 'Price stays', text: 'Nothing changes on the shelf.' },
  auto: {
    icon: CircleCheck,
    title: 'Applied automatically',
    text: 'Small enough to go straight to the shelf label.',
  },
  manager: {
    icon: Hand,
    title: 'Waits for a manager',
    text: 'Cuts deeper than 30% need a person to say yes.',
  },
} as const

function heldReason(asked: number, hoursLeft: number, { price }: Outcome) {
  if (hoursLeft > BELOW_COST_HOURS)
    return `Held at ${rupees(price)}: going below the ${rupees(EXAMPLE.cost)} cost is only allowed in the last ${BELOW_COST_HOURS} hours.`
  return `Held at ${rupees(price)}: ${percent(asked)} is past the ${percent(MAX_CUT)} limit.`
}

export function TryRules() {
  const [asked, setAsked] = useState(20)
  const [hours, setHours] = useState('10')
  const outcome = decide(asked / 100, Number(hours))
  const { icon: Icon, title, text } = TIERS[outcome.tier]
  return (
    <div className="try">
      <div className="try-inputs">
        <h3>{EXAMPLE.name}</h3>
        <p>
          Sells for {rupees(EXAMPLE.list)}, costs the store {rupees(EXAMPLE.cost)}. Example product.
        </p>
        <Slider
          label="Discount an agent asks for"
          value={asked}
          onChange={(value: number) => setAsked(value)}
          min={0}
          max={60}
          step={5}
          valueDisplay="text"
          formatValue={(value) => `${value}%`}
        />
        <SegmentedControl label="Time until it expires" value={hours} onChange={setHours}>
          <SegmentedControlItem value="10" label="10 hours left" />
          <SegmentedControlItem value="4" label="4 hours left" />
        </SegmentedControl>
      </div>
      <div className="try-result" data-tier={outcome.tier} aria-live="polite">
        <span className="try-price" key={outcome.price}>{rupees(outcome.price)}</span>
        <strong><Icon size={22} aria-hidden /> {title}</strong>
        <p>{outcome.isHeld ? heldReason(asked / 100, Number(hours), outcome) : text}</p>
      </div>
    </div>
  )
}
