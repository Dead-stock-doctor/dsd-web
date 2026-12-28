import type { CSSProperties } from 'react'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { rupees } from '../format'
import { EXAMPLE } from './decide'
import { CUT_PRICE, FULL_PRICE_DAY, PLACES, SCENES, captionOpacity, clock, frameAt } from './milkDay'
import { Shoppers } from './Shoppers'
import { useStory } from './useStory'
import './story.css'

type Frame = ReturnType<typeof frameAt>

const ROW = 104
const clamp = (value: number) => Math.min(1, Math.max(0, value))
const mix = (from: number[], to: number[], t: number) =>
  `rgb(${from.map((channel, i) => Math.round(channel + (to[i] - channel) * t)).join(' ')})`

/** Where a carton lands in the bin: a loose pile, seven to a layer. */
function binSpot(order: number) {
  return {
    x: 226 + (order % 7) * 26 + Math.floor(order / 7) * 5,
    y: 500 - Math.floor(order / 7) * 26,
    turn: ((order * 37) % 70) - 35,
  }
}

function Carton({ place, frame, isStill }: { place: (typeof PLACES)[number]; frame: Frame; isStill: boolean }) {
  const { column, row, turn, binTurn } = place
  const x = 30 + column * 59
  const y = 26 + row * ROW
  const sold = clamp(frame.sold - turn)
  const binned = binTurn < 0 ? 0 : clamp(frame.binned - binTurn)
  const bin = binSpot(Math.max(0, binTurn))
  // With reduced motion a carton fades from one place to the other instead of falling.
  const isInBin = isStill ? binned >= 0.5 : binned > 0
  const fall = isStill ? (isInBin ? 1 : 0) : binned
  const opacity = (1 - sold) * (isStill ? Math.abs(1 - 2 * binned) : 1)
  if (opacity === 0) return null
  const dropped = fall * fall
  const move = `translate(${x + (bin.x - x) * fall} ${y + (bin.y - y) * dropped - (isStill ? 0 : sold * 16)})`
  return (
    <g transform={`${move} rotate(${bin.turn * fall} 24 36) scale(${1 - 0.3 * fall})`} opacity={opacity}>
      <path d="M0 24 10 4H38L48 24V74H0Z" fill="var(--carton)" />
      <path d="M36 24 38 4 48 24V74H36Z" fill="var(--carton-side)" />
      <path d="M10 0H38V7H10Z" fill="var(--band)" />
      <path d="M0 36H48V58H0Z" fill="var(--band)" />
      <circle cx="18" cy="47" r="6" fill="var(--carton)" />
      {binTurn >= 0 && frame.alert > 0 && (
        <path d="M-3 22 8 -4H40L51 22V77H-3Z" fill="none" stroke="var(--sticker)" strokeWidth="4" opacity={frame.alert} />
      )}
    </g>
  )
}

/** Closing time at full price: how far the lights are down, and how firmly the verdict has landed. */
function closing({ binned }: Frame) {
  const done = binned / FULL_PRICE_DAY.binned
  return { dark: clamp(done * 3), verdict: clamp((done - 0.9) / 0.1), done }
}

function Verdict({ frame, isStill }: { frame: Frame; isStill: boolean }) {
  const { dark, verdict } = closing(frame)
  if (dark === 0) return null
  const press = isStill ? 1 : 1 + (1 - verdict) * 0.6
  return (
    <g className="story-verdict">
      <text x="320" y="352" textAnchor="middle" opacity={dark}>
        {rupees(Math.round(frame.binned) * EXAMPLE.cost)} in the bin
      </text>
      <g transform={`translate(320 268) rotate(-7) scale(${press})`} opacity={verdict}>
        <rect x="-170" y="-42" width="340" height="84" rx="10" fill="#3a1712" stroke="#ff8a75" strokeWidth="6" />
        <text y="19" textAnchor="middle" className="stamp">DEAD STOCK</text>
      </g>
    </g>
  )
}

/** The shelf, its price labels, the bin under it and the people in front of it. */
function Scenery({ frame, moment, isStill }: { frame: Frame; moment: number; isStill: boolean }) {
  const { dull, cut, lesson } = frame
  const { dark, done } = closing(frame)
  // The view closes in on the bin as it fills.
  const zoom = isStill ? 1 : 1 + 0.42 * done * done * (3 - 2 * done)
  const paint = {
    '--carton': mix([251, 253, 255], [196, 190, 160], dull),
    '--carton-side': mix([211, 226, 234], [160, 154, 126], dull),
    '--band': mix([47, 134, 209], [112, 116, 104], dull),
  } as CSSProperties
  const cartons = PLACES.map((place) => {
    const isBinned = place.binTurn >= 0 && frame.binned > place.binTurn
    return { isBinned, node: <Carton key={place.turn} place={place} frame={frame} isStill={isStill} /> }
  })
  return (
    <svg className="story-shelf" viewBox="0 0 640 590" aria-hidden style={paint}>
      <g transform={`translate(320 590) scale(${zoom}) translate(-320 -590)`}>
      <rect width="640" height="440" rx="20" fill="#14573f" />
      {[0, 1, 2, 3].map((row) => (
        <g key={row} transform={`translate(0 ${row * ROW})`}>
          <rect x="14" y="22" width="612" height="78" fill="#0f4834" />
          <rect x="6" y="100" width="628" height="22" rx="3" fill="#dfe9e2" />
          {[60, 286, 512].map((x) => (
            <g key={x}>
              <rect x={x} y="99" width="68" height="24" rx="4" fill="#fff" />
              <rect x={x} y="99" width="68" height="24" rx="4" fill="var(--sticker)" opacity={cut} />
              <text x={x + 34} y="118" textAnchor="middle" opacity={cut < 0.5 ? 1 - cut * 2 : 0}>₹{EXAMPLE.list}</text>
              <text x={x + 34} y="118" textAnchor="middle" opacity={cut > 0.5 ? cut * 2 - 1 : 0}>₹{CUT_PRICE}</text>
            </g>
          ))}
        </g>
      ))}
      {cartons.filter(({ isBinned }) => !isBinned).map(({ node }) => node)}
      {dark > 0 && (
        <g opacity={dark}>
          <rect width="640" height="440" rx="20" fill="#0b120f" opacity=".72" />
          <path d="M276 0H364L500 590H140Z" fill="#fff3c4" opacity=".13" />
        </g>
      )}
      <path d="M204 496H436L424 506H216Z" fill="#0a1f18" />
      {cartons.filter(({ isBinned }) => isBinned).map(({ node }) => node)}
      <path d="M200 504H440L422 588H218Z" fill="#48564f" />
      <path d="M194 496H446V510H194Z" fill="#6b7a72" />
      <path d="M262 522 268 574M320 522V574M378 522 372 574" stroke="#33403a" strokeWidth="6" strokeLinecap="round" />
      {dark > 0 && (
        <path
          d="M262 452C250 436 274 424 262 406M322 444C310 428 334 414 322 396M380 452C368 436 392 424 380 406"
          fill="none" stroke="#b9c48a" strokeWidth="6" strokeLinecap="round" opacity={dark * done}
        />
      )}
      <Verdict frame={frame} isStill={isStill} />
      <Shoppers moment={moment} isStill={isStill} />
      </g>
      {lesson > 0 && (
        <g opacity={lesson} className="story-lesson">
          <rect x="70" y="118" width="500" height="204" rx="18" fill="var(--sticker)" />
          <text x="104" y="172">New lesson</text>
          <text x="104" y="224" className="big">Dairy, 6 to 12 hours left:</text>
          <text x="104" y="272" className="big">mark it down 30%</text>
        </g>
      )}
    </svg>
  )
}

/** The page's long middle: scrolling moves the clock, and the shelf, the price and the bin follow it. */
export function Story() {
  const { track, position } = useStory(SCENES.length)
  const isStill = useMediaQuery('(prefers-reduced-motion: reduce)')
  const frame = frameAt(position)
  const { day } = SCENES[frame.scene]
  return (
    <section
      id="story"
      className="story"
      ref={track}
      aria-labelledby="story-title"
      style={{ '--scenes': SCENES.length, '--ground': `rgb(${frame.ground})` } as CSSProperties}
    >
      <div className="story-stage">
        <h2 id="story-title" className="story-hidden">One shelf of milk, the same day twice</h2>
        <div className="wrap">
          <div className="captions">
            {SCENES.map(({ title, text, result, isDark }, i) => (
              <div key={title} className="caption" data-dark={isDark} style={{ '--shown': captionOpacity(i, position) } as CSSProperties}>
                <h3>{title}</h3>
                <p>{text}</p>
                {result && <strong>{result}</strong>}
              </div>
            ))}
          </div>
          <div className="story-view">
            <div className="story-board" aria-hidden>
              <span className="story-day" data-day={day}>{day === 1 ? 'Full price all day' : 'With RotBusters.ai'}</span>
              <span><b>{clock(frame.hour)}</b></span>
              <span><b>{rupees(frame.cut > 0.5 ? CUT_PRICE : EXAMPLE.list)}</b><i> each</i></span>
              <span><b>{frame.left}</b> left</span>
            </div>
            <Scenery frame={frame} moment={position} isStill={isStill} />
          </div>
        </div>
        <p className="story-foot" data-dark={SCENES[frame.scene].isDark}>
          Example figures. <a href="#rules">Skip the story</a>
        </p>
      </div>
    </section>
  )
}
