/** Pages sit side by side in this order, so going to a later one slides left and back slides right. */
const ORDER = ['/', '/login', '/signup', '/today', '/lessons', '/learning-curve', '/accounts']
let current = window.location.pathname
let hasMoved = false

export function noteNavigation(to: string) {
  document.documentElement.dataset.direction = ORDER.indexOf(to) < ORDER.indexOf(current) ? 'back' : 'forward'
  current = to
  hasMoved = true
}

/** After a page change, puts the keyboard and screen reader at the new page's title. Not on the first load. */
export function focusTitle(title: HTMLHeadingElement | null) {
  if (hasMoved) title?.focus({ preventScroll: true })
}

// Registered before the router's own listener, so the direction is right for Back and Forward too.
window.addEventListener('popstate', () => noteNavigation(window.location.pathname))
