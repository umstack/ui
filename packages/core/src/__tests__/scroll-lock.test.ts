import { afterEach, describe, expect, it, vi } from 'vitest'
import { isScrollLocked, lockScroll } from '../scroll-lock.js'

afterEach(() => {
  document.documentElement.removeAttribute('style')
  document.documentElement.removeAttribute('data-um-scroll-locked')
  document.body.removeAttribute('style')
  vi.restoreAllMocks()
})

describe('lockScroll', () => {
  it('compensates scrollbar gap without jump and restores styles only when the last concurrent lock releases', () => {
    const html = document.documentElement
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1016)
    vi.spyOn(html, 'clientWidth', 'get').mockImplementation(() => (html.style.overflow === 'hidden' ? 1016 : 1000))
    document.body.style.paddingInlineEnd = '8px'
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ paddingInlineEnd: '8px' } as CSSStyleDeclaration)

    expect(isScrollLocked()).toBe(false)

    const releaseA = lockScroll({ strategy: 'overflow' })
    expect(isScrollLocked()).toBe(true)
    expect(document.documentElement.style.overflow).toBe('hidden')
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.body.style.paddingInlineEnd).toBe('24px')
    expect(document.documentElement.style.getPropertyValue('--um-scrollbar-width')).toBe('16px')
    expect(document.documentElement.getAttribute('data-um-scroll-locked')).toBe('true')

    const releaseB = lockScroll({ strategy: 'overflow' })
    // Releasing first lock twice must keep page locked because B still holds a lock
    releaseA()
    releaseA()
    expect(isScrollLocked()).toBe(true)
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.body.style.paddingInlineEnd).toBe('24px')

    // Releasing last lock restores original styles
    releaseB()
    expect(isScrollLocked()).toBe(false)
    expect(document.documentElement.style.overflow).toBe('')
    expect(document.body.style.overflow).toBe('')
    expect(document.body.style.paddingInlineEnd).toBe('8px')
    expect(document.documentElement.style.getPropertyValue('--um-scrollbar-width')).toBe('')
    expect(document.documentElement.hasAttribute('data-um-scroll-locked')).toBe(false)
  })

  it('adds no padding when the page keeps its scrollbar gutter', () => {
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1016)
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000)
    const release = lockScroll({ strategy: 'overflow' })
    expect(document.body.style.paddingInlineEnd).toBe('')
    expect(document.documentElement.style.getPropertyValue('--um-scrollbar-width')).toBe('0px')
    release()
  })

  it('uses fixed body positioning and restores scroll position on iOS Safari strategy', () => {
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(420)
    vi.spyOn(window, 'scrollX', 'get').mockReturnValue(10)
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

    const release = lockScroll({ strategy: 'fixed', reserveScrollbarGap: false })
    expect(document.body.style.position).toBe('fixed')
    expect(document.body.style.top).toBe('-420px')
    expect(document.body.style.width).toBe('100%')

    release()
    expect(document.body.style.position).toBe('')
    expect(document.body.style.top).toBe('')
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith(10, 420)
  })
})
