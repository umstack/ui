// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flattenTocItems, TableOfContentsController } from '../index.js'

/** A page of sections in a scroller. jsdom has no layout, so tops follow from the heights and the scroll position. */
function page(heights: Record<string, number>, { viewport = 600, scroller = document.documentElement, viewTop = 0 } = {}) {
  const total = Object.values(heights).reduce((sum, height) => sum + height, 0)
  const position = { scroll: 0 }
  Object.defineProperties(scroller, {
    scrollHeight: { configurable: true, get: () => total },
    clientHeight: { configurable: true, get: () => viewport },
    scrollTop: { configurable: true, get: () => position.scroll },
  })
  const box = (top: number, height: number) => ({ top, bottom: top + height, height } as DOMRect)
  if (scroller !== document.documentElement) scroller.getBoundingClientRect = () => box(viewTop, viewport)
  let offset = 0
  for (const [id, height] of Object.entries(heights)) {
    const start = offset
    offset += height
    const section = document.createElement('section')
    section.id = id
    section.getBoundingClientRect = () => box(viewTop + start - position.scroll, height)
    ;(scroller === document.documentElement ? document.body : scroller).append(section)
  }
  const scrollTo = (top: number) => {
    position.scroll = Math.min(Math.max(0, top), Math.max(0, total - viewport))
    ;(scroller === document.documentElement ? document : scroller).dispatchEvent(new Event('scroll', { bubbles: scroller === document.documentElement }))
  }
  return { scrollTo }
}

let controller: TableOfContentsController | undefined
let active: string | undefined

function track(ids: string[], offset = 96) {
  const items = flattenTocItems(ids.map(id => ({ id, label: id })))
  controller = new TableOfContentsController({ getItems: () => items, getOffset: () => offset, onActive: id => { active = id } })
  controller.connect()
  return controller
}

beforeEach(() => { vi.stubGlobal('innerHeight', 600) })
afterEach(() => {
  controller?.disconnect()
  controller = undefined
  active = undefined
  for (const key of ['scrollHeight', 'clientHeight', 'scrollTop']) Reflect.deleteProperty(document.documentElement, key)
  document.body.replaceChildren()
  history.replaceState(null, '', location.pathname)
  vi.unstubAllGlobals()
})

describe('TableOfContents scroll tracking', () => {
  it('marks the last section at the very bottom, although it never reaches the top', () => {
    const { scrollTo } = page({ a: 900, b: 900, c: 120 })
    track(['a', 'b', 'c'])
    scrollTo(1_000)
    expect(active).toBe('b')
    scrollTo(5_000)
    expect(active).toBe('c')
    scrollTo(1_000)
    expect(active).toBe('b')
  })

  it('keeps the short section the reader chose, until they scroll away', () => {
    const { scrollTo } = page({ a: 1_500, b: 100, c: 100, d: 100 })
    const toc = track(['a', 'b', 'c', 'd'])
    toc.choose('c')
    // Smooth scrolling reports every step on the way.
    scrollTo(400)
    scrollTo(5_000)
    expect(active).toBe('c')
    scrollTo(100)
    scrollTo(5_000)
    expect(active).toBe('d')
  })

  it('marks the first section of a page that does not scroll', () => {
    const { scrollTo } = page({ a: 200, b: 200 })
    track(['a', 'b'])
    scrollTo(0)
    expect(active).toBe('a')
  })

  it('follows a scrolling panel and measures from its own top', () => {
    const panel = document.createElement('div')
    panel.style.overflowY = 'auto'
    document.body.append(panel)
    const { scrollTo } = page({ a: 900, b: 900, c: 900 }, { scroller: panel, viewTop: 200 })
    track(['a', 'b', 'c'])
    scrollTo(850)
    expect(active).toBe('b')
  })

  it('marks a chosen section that stops below a tall sticky header', () => {
    const { scrollTo } = page({ a: 900, b: 900, c: 900 })
    document.getElementById('b')!.style.scrollMarginTop = '160px'
    track(['a', 'b', 'c'])
    scrollTo(740)
    expect(active).toBe('b')
  })

  it('skips a section that is not shown', () => {
    const { scrollTo } = page({ a: 900, b: 900, c: 900 })
    const hidden = document.getElementById('b')!
    hidden.getBoundingClientRect = () => ({ top: 0, bottom: 0, height: 0 } as DOMRect)
    hidden.checkVisibility = () => false
    track(['a', 'b', 'c'])
    scrollTo(10)
    expect(active).toBe('a')
  })

  it('understands an address with letters that the browser encodes', () => {
    page({ вступ: 900, оцінки: 900 })
    track(['вступ', 'оцінки'])
    location.hash = '#оцінки'
    window.dispatchEvent(new Event('hashchange'))
    expect(active).toBe('оцінки')
  })

  it('keeps the section from the address the page was opened with', () => {
    const { scrollTo } = page({ a: 1_500, b: 100, c: 100 })
    history.replaceState(null, '', '#b')
    track(['a', 'b', 'c'])
    scrollTo(5_000)
    expect(active).toBe('b')
  })
})
