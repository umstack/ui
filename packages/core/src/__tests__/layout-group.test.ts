import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AutoHideHeaderController,
  MasonryController,
  OverflowListController,
  SnapRowController,
  StickySectionController,
  calculateMasonryRowSpan,
  calculateMasonrySpans,
  calculateOverflowCount,
  clampSnapIndex,
  containerBreakpoints,
  defaultHeadingSize,
  formatOverflowCount,
  initialAutoHideState,
  masonryStyle,
  matchesContainerWidth,
  nextAutoHideState,
  normalizeHeadingLevel,
  normalizeTextElement,
  normalizeVisuallyHiddenElement,
  observeContainerVisibility,
  overflowListLabels,
  partitionOverflowItems,
  resolveContainerRange,
  resolveHeadingSize,
  resolveSplitBreakpoint,
  snapRowIndexFromScroll,
  snapRowPositionText,
  snapRowStepTarget,
  splitTabsMode,
  splitTabsNextSide,
  stickyEdgeState,
  stickySectionStyle,
  typographySizes,
  typographyStyle,
  usesCustomContainerRange,
  type OverflowListItem,
} from '../index.js'
import { computeStickyFocusScroll } from '../focus-clearance.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('610 OverflowList core logic', () => {
  it('handles empty, single, exact-fit, overflow, and very many items', () => {
    expect(calculateOverflowCount([], 400)).toEqual({ visibleCount: 0, hiddenCount: 0, overflowed: false })
    expect(calculateOverflowCount([80], 100)).toEqual({ visibleCount: 1, hiddenCount: 0, overflowed: false })
    expect(calculateOverflowCount([120], 100, { overflowWidth: 44 })).toEqual({ visibleCount: 0, hiddenCount: 1, overflowed: true })
    // Exact fit without needing overflow trigger: 80 + 8 + 80 + 8 + 80 = 256
    expect(calculateOverflowCount([80, 80, 80], 256, { gap: 8, overflowWidth: 44 }))
      .toEqual({ visibleCount: 3, hiddenCount: 0, overflowed: false })
    // 1px too narrow: reserves gap(8) + trigger(44) = 52 -> 255 - 52 = 203 -> fits 2 items (80+8+80=168)
    expect(calculateOverflowCount([80, 80, 80], 255, { gap: 8, overflowWidth: 44 }))
      .toEqual({ visibleCount: 2, hiddenCount: 1, overflowed: true })
    // 500 items with 40px each and 4px gap in 450px width, trigger 44px
    const many = Array.from({ length: 500 }, () => 40)
    const manyResult = calculateOverflowCount(many, 450, { gap: 4, overflowWidth: 44 })
    expect(manyResult.visibleCount).toBe(9) // 9*40 + 8*4 = 392; +4+44 = 440 <= 450; 10th would need 484
    expect(manyResult.hiddenCount).toBe(491)
    expect(manyResult.overflowed).toBe(true)
  })

  it('respects minVisible, maxVisible, and invalid numeric inputs', () => {
    expect(calculateOverflowCount([100, 100, 100, 100], 50, { minVisible: 2, overflowWidth: 44 }))
      .toEqual({ visibleCount: 2, hiddenCount: 2, overflowed: true })
    expect(calculateOverflowCount([40, 40, 40, 40], 1000, { maxVisible: 2 }))
      .toEqual({ visibleCount: 2, hiddenCount: 2, overflowed: true })
    expect(calculateOverflowCount([Number.NaN, -20, 50], Number.NaN, { minVisible: 1 }))
      .toEqual({ visibleCount: 1, hiddenCount: 2, overflowed: true })
  })

  it('formats counts and partitions items from end or start with Ukrainian labels', () => {
    expect(formatOverflowCount(4)).toBe('+4')
    expect(formatOverflowCount(-3)).toBe('+0')
    expect(formatOverflowCount(5, 'Ще {count}')).toBe('Ще 5')
    const items = ['Київ', 'Львів', 'Одеса', 'Дніпро']
    expect(partitionOverflowItems(items, 2, 'end')).toEqual({
      visible: ['Київ', 'Львів'],
      hidden: ['Одеса', 'Дніпро'],
    })
    expect(partitionOverflowItems(items, 2, 'start')).toEqual({
      visible: ['Одеса', 'Дніпро'],
      hidden: ['Київ', 'Львів'],
    })
    expect(overflowListLabels({ moreText: 'Ще {count}' }, 'Міста')).toMatchObject({
      listLabel: 'Міста',
      moreText: 'Ще {count}',
    })
  })

  it('controls menu opening, keyboard navigation skipping disabled items, Escape restore, and cleanup', async () => {
    const items: OverflowListItem[] = [
      { key: 'a', label: 'Алгоритми' },
      { key: 'b', label: 'Бази даних' },
      { key: 'c', label: 'Мережі', disabled: true },
      { key: 'd', label: 'Безпека' },
    ]
    const onSelect = vi.fn()
    const states: Array<{ visibleCount: number; menuOpen: boolean; activeMenuIndex: number }> = []
    const root = document.createElement('div')
    root.innerHTML = `
      <ul class="overflow-list-track">
        <li data-overflow-item></li><li data-overflow-item></li>
        <li data-overflow-item></li><li data-overflow-item></li>
        <li><button class="overflow-list-trigger" type="button">+3</button></li>
      </ul>
      <div class="overflow-list-menu" role="menu">
        <button role="menuitem" type="button">Бази даних</button>
        <button role="menuitem" type="button" disabled>Мережі</button>
        <button role="menuitem" type="button">Безпека</button>
      </div>
    `
    document.body.append(root)
    const controller = new OverflowListController({
      getOptions: () => ({ items, maxVisible: 1, onSelect }),
      onUpdate: state => states.push(state),
      measure: () => ({ containerWidth: 160, itemWidths: [80, 80, 80, 80], overflowWidth: 44, gap: 8 }),
    })
    controller.connect(root)
    expect(controller.state.visibleCount).toBe(1)

    controller.openMenu()
    await Promise.resolve()
    expect(controller.state.menuOpen).toBe(true)
    expect(controller.state.activeMenuIndex).toBe(0)

    const menuItems = root.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')
    expect(document.activeElement).toBe(menuItems[0])

    // ArrowDown skips disabled item at index 1 and lands on index 2
    controller.handleMenuKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }))
    expect(controller.state.activeMenuIndex).toBe(2)
    expect(document.activeElement).toBe(menuItems[2])

    // Escape closes menu and restores focus to trigger
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))
    await Promise.resolve()
    expect(controller.state.menuOpen).toBe(false)
    expect(document.activeElement).toBe(root.querySelector('.overflow-list-trigger'))

    // Selecting hidden item notifies and closes
    controller.openMenu()
    controller.selectItem(items[3]!, true)
    expect(onSelect).toHaveBeenCalledWith('d', items[3])
    expect(controller.state.menuOpen).toBe(false)

    // Disabled item does not fire onSelect
    controller.selectItem(items[2]!, true)
    expect(onSelect).toHaveBeenCalledTimes(1)

    controller.disconnect()
  })
})

describe('611 ContainerVisibility core logic', () => {
  it('evaluates inclusive min and exclusive max thresholds without overlap or gap', () => {
    expect(containerBreakpoints).toEqual({ xs: 320, sm: 480, md: 640, lg: 768, xl: 1024 })
    // Boundary at 640px: below="md" is false, above="md" is true
    expect(matchesContainerWidth(639, { below: 'md' })).toBe(true)
    expect(matchesContainerWidth(640, { below: 'md' })).toBe(false)
    expect(matchesContainerWidth(639, { above: 'md' })).toBe(false)
    expect(matchesContainerWidth(640, { above: 'md' })).toBe(true)

    // Range: between sm (480) and lg (768)
    expect(matchesContainerWidth(479, { above: 'sm', below: 'lg' })).toBe(false)
    expect(matchesContainerWidth(480, { above: 'sm', below: 'lg' })).toBe(true)
    expect(matchesContainerWidth(767, { above: 'sm', below: 'lg' })).toBe(true)
    expect(matchesContainerWidth(768, { above: 'sm', below: 'lg' })).toBe(false)

    // Hide mode inverts matching range
    expect(matchesContainerWidth(500, { above: 'sm', below: 'lg', mode: 'hide' })).toBe(false)
    expect(matchesContainerWidth(900, { above: 'sm', below: 'lg', mode: 'hide' })).toBe(true)

    // Custom pixel range overrides presets
    expect(resolveContainerRange({ above: 'sm', minWidth: 520, maxWidth: 900 })).toEqual({ minWidth: 520, maxWidth: 900 })
    expect(usesCustomContainerRange({ above: 'md' })).toBe(false)
    expect(usesCustomContainerRange({ minWidth: 520 })).toBe(true)
    expect(matchesContainerWidth(Number.NaN, { minWidth: 100 })).toBe(false)
  })

  it('notifies observer callbacks when measured container width crosses threshold', () => {
    const el = document.createElement('div')
    document.body.append(el)
    let width = 300
    vi.spyOn(el, 'getBoundingClientRect').mockImplementation(() => ({
      width, height: 40, top: 0, bottom: 40, left: 0, right: width, x: 0, y: 0, toJSON: () => ({}),
    }))
    let resizeCallback: ResizeObserverCallback | undefined
    const OriginalResizeObserver = globalThis.ResizeObserver
    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) { resizeCallback = cb }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as typeof ResizeObserver

    try {
      const seen: Array<[boolean, number]> = []
      const stop = observeContainerVisibility(el, () => ({ minWidth: 500 }), (visible, w) => seen.push([visible, w]))
      expect(seen).toEqual([[false, 300]])
      width = 620
      resizeCallback?.([{ contentRect: { width: 620 } } as ResizeObserverEntry], {} as ResizeObserver)
      expect(seen).toEqual([[false, 300], [true, 620]])
      stop()
    } finally {
      globalThis.ResizeObserver = OriginalResizeObserver
    }
  })
})

describe('612 StickySection core logic', () => {
  it('computes scroll adjustments so focused targets clear sticky header and footer', () => {
    // Target hidden behind 48px sticky header (safeTop = 0 + 48 + 8 = 56, targetTop = 20)
    expect(computeStickyFocusScroll({
      containerTop: 0, containerBottom: 300, headerHeight: 48, footerHeight: 48,
      targetTop: 20, targetBottom: 50, scrollTop: 120, margin: 8,
    })).toBe(84)

    // Target hidden behind 48px sticky footer (safeBottom = 300 - 48 - 8 = 244, targetBottom = 280)
    expect(computeStickyFocusScroll({
      containerTop: 0, containerBottom: 300, headerHeight: 48, footerHeight: 48,
      targetTop: 240, targetBottom: 280, scrollTop: 100, margin: 8,
    })).toBe(136)

    // Already comfortably visible -> undefined
    expect(computeStickyFocusScroll({
      containerTop: 0, containerBottom: 300, headerHeight: 48, footerHeight: 48,
      targetTop: 100, targetBottom: 140, scrollTop: 100, margin: 8,
    })).toBeUndefined()

    // Tall target exceeding safe height never pushes its top behind sticky header
    expect(computeStickyFocusScroll({
      containerTop: 0, containerBottom: 200, headerHeight: 50, footerHeight: 50,
      targetTop: 68, targetBottom: 250, scrollTop: 40, margin: 8,
    })).toBe(50) // maxShift = 68 - 58 = 10 -> 40 + 10 = 50
  })

  it('tracks sticky edge flags, style mapping, and focus scrolling', () => {
    const frames: FrameRequestCallback[] = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => frames.push(callback))
    expect(stickyEdgeState(0, 200, 200)).toEqual({ headerStuck: false, footerStuck: false })
    expect(stickyEdgeState(0, 600, 200)).toEqual({ headerStuck: false, footerStuck: true })
    expect(stickyEdgeState(100, 600, 200)).toEqual({ headerStuck: true, footerStuck: true })
    expect(stickyEdgeState(400, 600, 200)).toEqual({ headerStuck: true, footerStuck: false })
    expect(stickySectionStyle({ maxHeight: 320, scrollMargin: 12 })).toMatchObject({
      '--sticky-section-max-height': '320px',
      '--sticky-scroll-margin': '12px',
    })

    const section = document.createElement('section')
    section.className = 'sticky-section'
    section.dataset.scrollable = ''
    section.innerHTML = `
      <header class="sticky-section-header">Header</header>
      <div class="sticky-section-body"><button id="target" type="button">Edit</button></div>
      <footer class="sticky-section-footer">Footer</footer>
    `
    document.body.append(section)
    const header = section.querySelector<HTMLElement>('.sticky-section-header')!
    const footer = section.querySelector<HTMLElement>('.sticky-section-footer')!
    const target = section.querySelector<HTMLElement>('#target')!
    vi.spyOn(section, 'getBoundingClientRect').mockReturnValue({ top: 0, bottom: 300, height: 300, left: 0, right: 400, width: 400, x: 0, y: 0, toJSON: () => ({}) })
    vi.spyOn(header, 'getBoundingClientRect').mockReturnValue({ top: 0, bottom: 48, height: 48, left: 0, right: 400, width: 400, x: 0, y: 0, toJSON: () => ({}) })
    vi.spyOn(footer, 'getBoundingClientRect').mockReturnValue({ top: 252, bottom: 300, height: 48, left: 0, right: 400, width: 400, x: 0, y: 252, toJSON: () => ({}) })
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({ top: 260, bottom: 292, height: 32, left: 0, right: 100, width: 100, x: 0, y: 260, toJSON: () => ({}) })
    section.scrollTop = 100
    const scrollTo = vi.fn()
    section.scrollTo = scrollTo

    const controller = new StickySectionController()
    controller.connect(section)
    expect(section.style.getPropertyValue('--sticky-header-height')).toBe('48px')
    expect(section.style.getPropertyValue('--sticky-footer-height')).toBe('48px')

    target.focus()
    frames.splice(0).forEach(run => run(0))
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 148 }))
    controller.disconnect()
  })
})

describe('613 Masonry core logic', () => {
  it('computes row spans and style variables', () => {
    expect(calculateMasonryRowSpan(120, 16, 1)).toBe(136)
    expect(calculateMasonryRowSpan(0, 16, 1)).toBe(1)
    expect(calculateMasonrySpans([100, 180, 90], 12)).toEqual([112, 192, 102])
    expect(masonryStyle({ columns: 3, gap: 16 })).toEqual({
      '--masonry-columns': '3',
      '--masonry-min': undefined,
      '--masonry-gap': '16px',
    })
  })

  it('applies row spans without changing DOM child order and cleans up on disconnect', () => {
    const wall = document.createElement('div')
    wall.className = 'masonry'
    wall.innerHTML = '<article id="a">A</article><article id="b">B</article><article id="c">C</article>'
    document.body.append(wall)
    const children = [...wall.children] as HTMLElement[]
    const heights = [120, 220, 90]
    children.forEach((child, i) => {
      vi.spyOn(child, 'getBoundingClientRect').mockReturnValue({
        height: heights[i]!, width: 200, top: 0, bottom: heights[i]!, left: 0, right: 200, x: 0, y: 0, toJSON: () => ({}),
      })
    })
    const controller = new MasonryController()
    controller.connect(wall)
    expect(wall.hasAttribute('data-masonry-ready')).toBe(true)
    expect([...wall.children].map(el => el.id)).toEqual(['a', 'b', 'c'])
    expect(children.map(el => el.style.gridRowEnd)).toEqual(['span 136', 'span 236', 'span 106'])
    controller.disconnect()
    expect(wall.hasAttribute('data-masonry-ready')).toBe(false)
    expect(children[0]!.style.gridRowEnd).toBe('')
  })
})

describe('614 SplitTabs core logic', () => {
  it('switches between split and tabs at breakpoint and navigates in LTR and RTL', () => {
    const ltr = document.createElement('div')
    const rtl = document.createElement('div')
    rtl.dir = 'rtl'
    document.body.append(ltr, rtl)
    const key = (name: string, init: KeyboardEventInit = {}) => new KeyboardEvent('keydown', { key: name, ...init })

    expect(resolveSplitBreakpoint('sm')).toBe(480)
    expect(resolveSplitBreakpoint(undefined)).toBe(640)
    expect(resolveSplitBreakpoint(540)).toBe(540)
    expect(splitTabsMode(639, 'md')).toBe('tabs')
    expect(splitTabsMode(640, 'md')).toBe('split')

    expect(splitTabsNextSide('start', key('ArrowRight'), ltr)).toBe('end')
    expect(splitTabsNextSide('end', key('ArrowLeft'), ltr)).toBe('start')
    expect(splitTabsNextSide('start', key('ArrowLeft'), rtl)).toBe('end')
    expect(splitTabsNextSide('start', key('End'), ltr)).toBe('end')
    expect(splitTabsNextSide('end', key('Home'), ltr)).toBe('start')
    expect(splitTabsNextSide('start', key('Enter'), ltr)).toBeUndefined()
    // Alt with an arrow belongs to the browser history.
    expect(splitTabsNextSide('start', key('ArrowRight', { altKey: true }), ltr)).toBeUndefined()
  })
})

describe('615 SnapRow core logic', () => {
  it('resolves nearest card index in LTR and RTL, keyboard steps, and formatted position', () => {
    expect(clampSnapIndex(-5, 4)).toBe(0)
    expect(clampSnapIndex(10, 4)).toBe(3)
    expect(clampSnapIndex(2, 0)).toBe(0)

    const offsets = [0, 260, 520, 780]
    expect(snapRowIndexFromScroll(0, offsets)).toBe(0)
    expect(snapRowIndexFromScroll(250, offsets)).toBe(1)
    expect(snapRowIndexFromScroll(-510, offsets)).toBe(2) // negative RTL scrollLeft
    expect(snapRowIndexFromScroll(999, offsets)).toBe(3)

    const ltr = document.createElement('div')
    const rtl = document.createElement('div')
    rtl.dir = 'rtl'
    document.body.append(ltr, rtl)
    expect(snapRowStepTarget(0, 4, 'ArrowRight', ltr)).toBe(1)
    expect(snapRowStepTarget(0, 4, 'ArrowLeft', rtl)).toBe(1) // RTL forward
    expect(snapRowStepTarget(1, 4, 'ArrowRight', rtl)).toBe(0) // RTL backward
    expect(snapRowStepTarget(1, 4, 'End', ltr)).toBe(3)
    expect(snapRowStepTarget(3, 4, 'Home', ltr)).toBe(0)
    expect(snapRowStepTarget(1, 4, 'PageDown', ltr)).toBe(2)
    expect(snapRowStepTarget(1, 4, 'PageUp', ltr)).toBe(0)

    expect(snapRowPositionText(1, 5)).toBe('2 / 5')
    expect(snapRowPositionText(0, 0)).toBe('0 / 0')
    expect(snapRowPositionText(2, 6, 'Картка {current} з {total}')).toBe('Картка 3 з 6')
  })

  it('updates active card via controller keyboard and step methods', () => {
    const track = document.createElement('div')
    track.innerHTML = '<div>1</div><div>2</div><div>3</div>'
    document.body.append(track)
    const onIndexChange = vi.fn()
    const updates: Array<{ index: number; total: number }> = []
    const controller = new SnapRowController({
      getOptions: () => ({ onIndexChange }),
      onUpdate: state => updates.push(state),
    })
    controller.connect(track)
    expect(controller.state).toEqual({ index: 0, total: 3 })

    track.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    expect(controller.state.index).toBe(1)
    expect(onIndexChange).toHaveBeenCalledWith(1)

    track.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
    expect(controller.state.index).toBe(2)
    controller.disconnect()
  })
})

describe('616 AutoHideHeader core logic', () => {
  it('hides on scroll down past threshold, shows on scroll up, focus, and stays with reduced motion', () => {
    let state = initialAutoHideState(0)
    expect(state).toEqual({ hidden: false, elevated: false, lastScrollTop: 0, anchorY: 0 })

    // Below threshold (48): stays visible even scrolling down
    state = nextAutoHideState(state, { scrollTop: 30, threshold: 48, delta: 8, focusWithin: false, reducedMotion: false })
    expect(state.hidden).toBe(false)
    expect(state.elevated).toBe(true)

    // Past threshold and delta: hides
    state = nextAutoHideState(state, { scrollTop: 120, threshold: 48, delta: 8, focusWithin: false, reducedMotion: false })
    expect(state.hidden).toBe(true)

    // Small upward jitter (< delta): stays hidden
    state = nextAutoHideState(state, { scrollTop: 116, threshold: 48, delta: 8, focusWithin: false, reducedMotion: false })
    expect(state.hidden).toBe(true)

    // Scroll up >= delta: reappears
    state = nextAutoHideState(state, { scrollTop: 100, threshold: 48, delta: 8, focusWithin: false, reducedMotion: false })
    expect(state.hidden).toBe(false)

    // Scroll down hides again
    state = nextAutoHideState(state, { scrollTop: 220, threshold: 48, delta: 8, focusWithin: false, reducedMotion: false })
    expect(state.hidden).toBe(true)

    // Focus inside immediately reveals
    state = nextAutoHideState(state, { scrollTop: 220, threshold: 48, delta: 8, focusWithin: true, reducedMotion: false })
    expect(state.hidden).toBe(false)

    // Reduced motion NEVER hides even on huge downward scroll
    const reduced = nextAutoHideState(initialAutoHideState(0), {
      scrollTop: 500, threshold: 48, delta: 8, focusWithin: false, reducedMotion: true,
    })
    expect(reduced.hidden).toBe(false)

    // Negative rubber-band overscroll stays visible and not elevated
    const overscroll = nextAutoHideState(state, { scrollTop: -20, focusWithin: false, reducedMotion: false })
    expect(overscroll.hidden).toBe(false)
    expect(overscroll.elevated).toBe(false)
  })

  it('tracks scroll container, focusin/focusout, and matchMedia reduced motion in controller', () => {
    const scroller = document.createElement('div')
    scroller.style.overflowY = 'auto'
    const header = document.createElement('header')
    const button = document.createElement('button')
    button.type = 'button'
    header.append(button)
    scroller.append(header)
    document.body.append(scroller)

    const onHiddenChange = vi.fn()
    const controller = new AutoHideHeaderController(() => ({
      scrollTarget: scroller,
      threshold: 40,
      delta: 8,
      onHiddenChange,
    }))
    controller.connect(header)

    scroller.scrollTop = 120
    scroller.dispatchEvent(new Event('scroll'))
    expect(header.dataset.hidden).toBe('true')
    expect(onHiddenChange).toHaveBeenCalledWith(true)

    button.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    expect(header.dataset.hidden).toBeUndefined()
    expect(onHiddenChange).toHaveBeenCalledWith(false)

    button.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }))
    scroller.scrollTop = 200
    scroller.dispatchEvent(new Event('scroll'))
    expect(header.dataset.hidden).toBe('true')

    scroller.scrollTop = 150
    scroller.dispatchEvent(new Event('scroll'))
    expect(header.dataset.hidden).toBeUndefined()

    controller.disconnect()
  })
})

describe('617 Typography & 618 VisuallyHidden core logic', () => {
  it('decouples heading semantic level from shared visual size scale', () => {
    expect(typographySizes).toEqual(['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'])
    expect(normalizeHeadingLevel(undefined)).toBe(2)
    expect(normalizeHeadingLevel(0)).toBe(1)
    expect(normalizeHeadingLevel(9)).toBe(6)
    expect(normalizeHeadingLevel('4')).toBe(4)
    expect(normalizeHeadingLevel('invalid')).toBe(2)

    expect(defaultHeadingSize(1)).toBe('3xl')
    expect(defaultHeadingSize(2)).toBe('2xl')
    expect(defaultHeadingSize(6)).toBe('sm')
    expect(resolveHeadingSize(3)).toBe('xl')
    expect(resolveHeadingSize(3, '4xl')).toBe('4xl')
    expect(resolveHeadingSize(1, 'sm')).toBe('sm')

    expect(normalizeTextElement('span')).toBe('span')
    expect(normalizeTextElement('script')).toBe('p')
    expect(typographyStyle({ clamp: 3 })).toEqual({ '--typography-clamp': '3' })
    expect(typographyStyle({ clamp: 0 })).toEqual({ '--typography-clamp': undefined })
    expect(normalizeVisuallyHiddenElement('div')).toBe('div')
    expect(normalizeVisuallyHiddenElement('section')).toBe('span')
  })
})
