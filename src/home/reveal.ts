import { useEffect } from 'react'

/** Marks each moving part of the page as below, in or above the visible area; home.css does the rest. */
export function useReveal() {
  useEffect(() => {
    const watch = (selector: string, rootMargin: string) => {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const { target, isIntersecting, boundingClientRect } of entries) {
            const seen = isIntersecting ? 'in' : boundingClientRect.top < 0 ? 'above' : 'below'
            ;(target as HTMLElement).dataset.seen = seen
          }
        },
        { rootMargin },
      )
      document.querySelectorAll(selector).forEach((part) => observer.observe(part))
      return observer
    }
    // Clear of the fixed header, and a little way into view. The steps play a five-second sequence, so
    // they wait until they are properly on screen.
    const observers = [
      watch('.home :is(.rise, .track)', '-80px 0px -8% 0px'),
      watch('.home .steps', '-80px 0px -30% 0px'),
    ]
    return () => observers.forEach((observer) => observer.disconnect())
  }, [])
}
