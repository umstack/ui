export interface VisualViewportState {
  width: number
  height: number
  offsetTop: number
  offsetLeft: number // rtl: W3C VisualViewport physical coordinate
  pageTop: number
  pageLeft: number // rtl: W3C VisualViewport physical coordinate
  scale: number
  /** Pixels occluded at the bottom by a virtual keyboard (0 while pinch-zoomed). */
  keyboardInset: number
  /** True when `keyboardInset` meets or exceeds `keyboardThreshold`. */
  keyboardOpen: boolean
}

export interface VisualViewportOptions {
  /** Minimum bottom viewport shrinkage in px to consider an on-screen keyboard open. Defaults to `120`. */
  keyboardThreshold?: number
}

export const SERVER_VISUAL_VIEWPORT: VisualViewportState = Object.freeze({
  width: 0,
  height: 0,
  offsetTop: 0,
  offsetLeft: 0, // rtl: W3C VisualViewport physical coordinate
  pageTop: 0,
  pageLeft: 0, // rtl: W3C VisualViewport physical coordinate
  scale: 1,
  keyboardInset: 0,
  keyboardOpen: false,
})

function sameState(a: VisualViewportState, b: VisualViewportState): boolean {
  return (
    a.width === b.width
    && a.height === b.height
    && a.offsetTop === b.offsetTop
    && a.offsetLeft === b.offsetLeft // rtl: W3C VisualViewport physical coordinate
    && a.pageTop === b.pageTop
    && a.pageLeft === b.pageLeft // rtl: W3C VisualViewport physical coordinate
    && a.scale === b.scale
    && a.keyboardInset === b.keyboardInset
    && a.keyboardOpen === b.keyboardOpen
  )
}

/** Read the current visible viewport rectangle and on-screen keyboard inset. Safe during SSR. */
export function getVisualViewportState(options: VisualViewportOptions = {}): VisualViewportState {
  if (typeof window === 'undefined') return SERVER_VISUAL_VIEWPORT

  const threshold = options.keyboardThreshold ?? 120
  const vv = window.visualViewport
  if (!vv) {
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      offsetTop: 0,
      offsetLeft: 0, // rtl: W3C VisualViewport physical coordinate
      pageTop: window.scrollY ?? 0,
      pageLeft: window.scrollX ?? 0, // rtl: W3C VisualViewport physical coordinate
      scale: 1,
      keyboardInset: 0,
      keyboardOpen: false,
    }
  }

  const scale = vv.scale || 1
  const zoomed = Math.abs(scale - 1) >= 0.05
  const layoutHeight = window.innerHeight || document.documentElement?.clientHeight || vv.height
  const rawInset = zoomed ? 0 : Math.max(0, Math.round(layoutHeight - vv.height - vv.offsetTop))

  return {
    width: vv.width,
    height: vv.height,
    offsetTop: vv.offsetTop,
    offsetLeft: vv.offsetLeft, // rtl: W3C VisualViewport physical coordinate
    pageTop: vv.pageTop,
    pageLeft: vv.pageLeft, // rtl: W3C VisualViewport physical coordinate
    scale,
    keyboardInset: rawInset,
    keyboardOpen: rawInset >= threshold,
  }
}

/**
 * Observe `window.visualViewport` resize and scroll events (plus window resize/orientationchange)
 * to track the visible area while a mobile keyboard is open. Emits the current state immediately.
 */
export function observeVisualViewport(
  listener: (state: VisualViewportState) => void,
  options?: VisualViewportOptions | (() => VisualViewportOptions),
): () => void {
  if (typeof window === 'undefined') return () => {}

  const readOptions = (): VisualViewportOptions => (typeof options === 'function' ? options() : options) ?? {}
  let current = getVisualViewportState(readOptions())
  listener(current)

  const events = new AbortController()
  const { signal } = events
  const passive = { passive: true, signal }

  const update = () => {
    const next = getVisualViewportState(readOptions())
    if (sameState(current, next)) return
    current = next
    listener(next)
  }

  const vv = window.visualViewport
  if (vv) {
    vv.addEventListener('resize', update, passive)
    vv.addEventListener('scroll', update, passive)
  }
  window.addEventListener('resize', update, passive)
  window.addEventListener('orientationchange', update, passive)

  return () => {
    events.abort()
  }
}
