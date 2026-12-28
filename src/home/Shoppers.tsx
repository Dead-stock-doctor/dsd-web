import { CAST, whereIs, type Shopper } from './cast'

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const FLOOR = 580

function Person({ shopper, moment, isStill }: { shopper: Shopper; moment: number; isStill: boolean }) {
  const { coat, trousers, skin, hair, hasLongHair, path, buysAt } = shopper
  const spot = whereIs(shopper, moment)
  if (!spot) return null
  // With reduced motion they fade in where they would have stopped, and never cross the screen.
  const [, [arrives, rest], [leaves]] = path
  const x = isStill ? rest : spot.x
  const facing = isStill ? (rest < 320 ? 1 : -1) : spot.facing
  const opacity = isStill
    ? clamp((moment - arrives) / 0.15 + 1) * clamp((leaves - moment) / 0.15 + 1)
    : clamp((x + 30) / 80) * clamp((670 - x) / 80) // gone before the edge of the drawing cuts them off
  const swing = isStill || !spot.isWalking ? 0 : Math.sin(x / 26) * 24
  const bob = Math.abs(swing) / 8
  const hasMilk = buysAt !== undefined && moment >= buysAt
  return (
    <g transform={`translate(${x} ${FLOOR + bob - 3}) scale(${facing} 1)`} opacity={opacity}>
      <ellipse cy={5 - bob} rx="46" ry="6" fill="#0a1f18" opacity=".25" />
      {[-swing, swing].map((angle, leg) => (
        <g key={leg} transform={`rotate(${angle} 0 -112)`}>
          <path d="M-13-116H13L10-8H-9Z" fill={trousers} />
          <path d="M-10-10H10L24-2V3H-10Z" fill="#1c2420" />
          {leg === 0 && <path d="M-13-116H13L10-8H-9Z" fill="#000" opacity=".18" />}
        </g>
      ))}
      {hasLongHair && <path d="M-26-246C-34-214-32-196-26-186H4V-246Z" fill={hair} />}
      <path d="M-9-214H9V-190H-9Z" fill={skin} />
      <path d="M-28-176C-28-194-14-200 0-200S26-194 27-176L31-92H-32Z" fill={coat} />
      <path d="M-28-176C-28-194-14-200-6-200C-16-170-18-130-16-92H-32Z" fill="#000" opacity=".12" />
      <circle cx="2" cy="-232" r="25" fill={skin} />
      <path d="M-24-226C-28-256-8-266 8-262C22-260 28-250 27-242C12-248-4-246-10-236C-12-228-16-222-20-220Z" fill={hair} />
      <circle cx="16" cy="-232" r="2.6" fill="#1c1512" />
      {hasMilk && <path d="M12-222Q17-216 22-221" stroke="#1c1512" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
      {hasMilk &&
        [30, 52].map((left, i) => (
          <g key={left} transform={`translate(${left} ${-138 - i * 4}) rotate(${i * 8 - 4})`}>
            <path d="M0 14 5 2H17L22 14V44H0Z" fill="#fbfdff" />
            <path d="M0 18H22V32H0Z" fill="#2f86d1" />
          </g>
        ))}
      <path d="M22-104H84L76-66H30Z" fill="#48564f" />
      <path d="M18-108H88V-99H18Z" fill="#6b7a72" />
      <path d="M0-178C2-150 18-130 48-116" stroke={coat} strokeWidth="17" fill="none" strokeLinecap="round" />
      <path d="M0-178C2-150 18-130 48-116" stroke="#000" strokeWidth="17" fill="none" strokeLinecap="round" opacity=".1" />
      <circle cx="51" cy="-113" r="9" fill={skin} />
    </g>
  )
}

function Bubble({ shopper: { says, path }, moment }: { shopper: Shopper; moment: number }) {
  if (!says) return null
  const opacity = clamp((moment - says.from) / 0.07) * clamp((says.to - moment) / 0.07)
  if (opacity === 0) return null
  const x = path[1][1]
  return (
    <g opacity={opacity} className="story-says">
      <path d={`M${x + 18} 262H${x + 46}L${x + 14} 312Z`} fill="#fff" />
      <rect x={x - 88} y="206" width="262" height="62" rx="18" fill="#fff" />
      <text x={x + 43} y="246" textAnchor="middle">{says.text}</text>
    </g>
  )
}

/** The people in front of the shelf. They ignore the milk at full price, and take it once it is marked down. */
export function Shoppers({ moment, isStill }: { moment: number; isStill: boolean }) {
  return (
    <>
      {CAST.map((shopper) => <Person key={shopper.id} shopper={shopper} moment={moment} isStill={isStill} />)}
      {CAST.map((shopper) => <Bubble key={shopper.id} shopper={shopper} moment={moment} />)}
    </>
  )
}
