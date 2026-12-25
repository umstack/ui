export type ScrollLockStrategy = 'auto' | 'overflow' | 'fixed'

export interface ScrollLockOptions {
  /** Target document to lock. Defaults to `globalThis.document`. */
  document?: Document
  /**
   * Lock strategy. `'auto'` selects `'fixed'` on iOS/iPadOS Safari (where `overflow: hidden`
   * still lets rubber-band scrolling move the page) and `'overflow'` elsewhere.
   */
  strategy?: ScrollLockStrategy
  /** Add compensating `padding-inline-end` for the hidden scrollbar to prevent layout jump. Defaults to `true`. */
  reserveScrollbarGap?: boolean
}

interface SavedStyles {
  htmlOverflow: string
  htmlScrollbarVar: string
  hadLockedAttr: boolean
  bodyOverflow: string
  bodyPaddingInlineEnd: string
  bodyPosition: string
  bodyTop: string
  bodyInsetInline: string
  bodyWidth: string
  scrollX: number
  scrollY: number
  strategy: 'overflow' | 'fixed'
}

interface ScrollLockRecord {
  tokens: Set<symbol>
  saved: SavedStyles
}

const lockRecords = new WeakMap<Document, ScrollLockRecord>()

/** Every iOS browser uses WebKit, so this is true for all of them. */
function isIos(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const platform = navigator.platform || ''
  return /iP(ad|hone|od)/.test(platform)
    || /iP(ad|hone|od)/.test(ua)
    || (platform === 'MacIntel' && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1)
}

function resolveStrategy(strategy: ScrollLockStrategy = 'auto'): 'overflow' | 'fixed' {
  if (strategy === 'overflow' || strategy === 'fixed') return strategy
  return isIos() ? 'fixed' : 'overflow'
}

/** Whether page scrolling is currently locked on `doc` (defaults to `globalThis.document`). */
export function isScrollLocked(doc: Document | undefined = typeof document === 'undefined' ? undefined : document): boolean {
  if (!doc) return false
  const record = lockRecords.get(doc)
  return Boolean(record && record.tokens.size > 0)
}

/**
 * Lock page scrolling without layout jump, safely reference-counted across concurrent callers,
 * with iOS Safari fixed-body lock and scroll position restoration.
 * Returns an idempotent unlock function. Safe to call during SSR.
 */
export function lockScroll(options: ScrollLockOptions = {}): () => void {
  const doc = options.document ?? (typeof document === 'undefined' ? undefined : document)
  if (!doc || !doc.body) return () => {}

  const token = Symbol('scroll-lock')
  let record = lockRecords.get(doc)

  if (!record) {
    const html = doc.documentElement
    const body = doc.body
    const win = doc.defaultView
    const strategy = resolveStrategy(options.strategy)
    const reserveGap = options.reserveScrollbarGap !== false
    const scrollX = win?.scrollX ?? 0
    const scrollY = win?.scrollY ?? 0

    const saved: SavedStyles = {
      htmlOverflow: html.style.overflow,
      htmlScrollbarVar: html.style.getPropertyValue('--um-scrollbar-width'),
      hadLockedAttr: html.hasAttribute('data-um-scroll-locked'),
      bodyOverflow: body.style.overflow,
      bodyPaddingInlineEnd: body.style.paddingInlineEnd,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyInsetInline: body.style.insetInline,
      bodyWidth: body.style.width,
      scrollX,
      scrollY,
      strategy,
    }

    // Measure what hiding the scrollbar really gives back: `scrollbar-gutter: stable` and overlay scrollbars give nothing.
    const widthBefore = html.clientWidth
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    const gap = reserveGap ? Math.max(0, html.clientWidth - widthBefore) : 0

    if (gap > 0) {
      const computedPad = Number.parseFloat(getComputedStyle(body).paddingInlineEnd) || 0
      body.style.paddingInlineEnd = `${computedPad + gap}px`
      html.style.setProperty('--um-scrollbar-width', `${gap}px`)
    } else {
      html.style.setProperty('--um-scrollbar-width', '0px')
    }

    html.setAttribute('data-um-scroll-locked', 'true')

    if (strategy === 'fixed') {
      body.style.position = 'fixed'
      body.style.top = `${-scrollY}px`
      body.style.insetInline = '0'
      body.style.width = '100%'
    }

    record = { tokens: new Set([token]), saved }
    lockRecords.set(doc, record)
  } else {
    record.tokens.add(token)
  }

  let released = false
  return () => {
    if (released) return
    released = true

    const active = lockRecords.get(doc)
    if (!active) return
    active.tokens.delete(token)
    if (active.tokens.size > 0) return

    lockRecords.delete(doc)
    const { saved } = active
    const html = doc.documentElement
    const body = doc.body
    const win = doc.defaultView

    html.style.overflow = saved.htmlOverflow
    if (saved.htmlScrollbarVar) {
      html.style.setProperty('--um-scrollbar-width', saved.htmlScrollbarVar)
    } else {
      html.style.removeProperty('--um-scrollbar-width')
    }
    if (!saved.hadLockedAttr) {
      html.removeAttribute('data-um-scroll-locked')
    }

    body.style.overflow = saved.bodyOverflow
    body.style.paddingInlineEnd = saved.bodyPaddingInlineEnd

    if (saved.strategy === 'fixed') {
      body.style.position = saved.bodyPosition
      body.style.top = saved.bodyTop
      body.style.insetInline = saved.bodyInsetInline
      body.style.width = saved.bodyWidth

      if (win && typeof win.scrollTo === 'function') {
        const prevBehavior = html.style.scrollBehavior
        html.style.scrollBehavior = 'auto'
        win.scrollTo(saved.scrollX, saved.scrollY)
        html.style.scrollBehavior = prevBehavior
      }
    }
  }
}
