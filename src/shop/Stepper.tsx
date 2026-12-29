import { Minus, Plus } from 'lucide-react'

type StepperProps = {
  /** What is counted, for screen readers. */
  name: string
  count: number
  max: number
  addLabel?: string
  onChange: (count: number) => void
}

/** "Add", which turns into − count + once there is one. */
export function Stepper({ name, count, max, addLabel = 'Add', onChange }: StepperProps) {
  if (count === 0) {
    return (
      <button type="button" className="add" disabled={max < 1} onClick={() => onChange(1)} aria-label={`${addLabel} ${name}`}>
        {max < 1 ? 'Out of stock' : <><Plus size={18} aria-hidden /> {addLabel}</>}
      </button>
    )
  }
  return (
    <div className="stepper" role="group" aria-label={name}>
      <button type="button" onClick={() => onChange(count - 1)} aria-label={`One less ${name}`}><Minus size={18} aria-hidden /></button>
      <output>{count}</output>
      <button type="button" disabled={count >= max} onClick={() => onChange(count + 1)} aria-label={`One more ${name}`}>
        <Plus size={18} aria-hidden />
      </button>
    </div>
  )
}
