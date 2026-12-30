import { afterEach, vi } from 'vitest'

const isBrowser = typeof window !== 'undefined' // only page tests run in jsdom

if (isBrowser) {
  const { cleanup } = await import('@testing-library/react')
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })
}

// jsdom lacks these; the design system and Recharts ask for them.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (isBrowser) {
  globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver
  window.matchMedia ??= ((query: string) => ({
    matches: false, media: query, onchange: null, addListener() {}, removeListener() {},
    addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
  Element.prototype.scrollIntoView ??= function scrollIntoView() {}
}
if (isBrowser && !HTMLDialogElement.prototype.showModal) {
  // jsdom has <dialog> but not its modal methods; open and close are enough for the page tests.
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.show = function show(this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}
