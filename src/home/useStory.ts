import { useEffect, useRef, useState } from 'react'

/** The first and last scene hold for this much of a scene before the page moves on. */
const HOLD = 0.35
const GLIDE_MS = 160

/** Where the reader is in a tall section, in scenes. It glides after the scroll, so a jumpy wheel still looks smooth. */
export function useStory(scenes: number) {
  const track = useRef<HTMLElement>(null)
  const [position, setPosition] = useState(-HOLD)

  useEffect(() => {
    let shown = -HOLD
    let frame = 0
    let last = 0
    const target = () => {
      const { top, height } = track.current!.getBoundingClientRect()
      const done = Math.min(1, Math.max(0, -top / (height - window.innerHeight)))
      return done * (scenes - 1 + 2 * HOLD) - HOLD
    }
    const draw = (now: number) => {
      const goal = target()
      const isThere = Math.abs(goal - shown) < 0.002
      shown = isThere ? goal : shown + (goal - shown) * (1 - Math.exp(-Math.min(64, now - last) / GLIDE_MS))
      last = now
      setPosition(shown)
      frame = isThere ? 0 : requestAnimationFrame(draw)
    }
    const wake = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }
    wake()
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
    }
  }, [scenes])

  return { track, position }
}
