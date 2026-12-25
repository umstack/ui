import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installFakeResizeObserver, placeElement } from './fake-layout.js'
import {
  AutoHideHeaderController,
  MasonryController,
  OverflowListController,
  SnapRowController,
  StickySectionController,
  formatOverflowCount,
  observeSplitTabsMode,
  overflowListLabels,
  splitTabsFocusedSide,
  splitTabsPreset,
  stickySectionScrolls,
  type OverflowListItem,
  type OverflowListOptions,
  type SnapRowOptions,
} from '../index.js'

let observers: ReturnType<typeof installFakeResizeObserver>
let frames: FrameRequestCallback[]
const nextFrame = () => frames.splice(0).forEach(run => run(0))

beforeEach(() => {
  observers = installFakeResizeObserver()
  frames = []
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => frames.push(callback))
})

afterEach(() => {
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('610 OverflowList', () => {
  /** A list that renders like an adapter: every item stays in the row and `hidden` follows the state. */
  function renderList(labels: string[], initial: Omit<OverflowListOptions, 'items'>) {
    const list = {
      width: 400,
      /** Width of each label, as if measured with the current font. */
      widths: new Map(labels.map(label => [label, 80])),
      items: labels.map((label): OverflowListItem => ({ key: label, label })),
      options: initial,
    }
    const root = document.createElement('div')
    root.className = 'overflow-list'
    root.innerHTML = '<ul class="overflow-list-track"></ul><div class="overflow-list-menu" role="menu" hidden></div>'
    const track = root.querySelector<HTMLElement>('ul')!
    const menu = root.querySelector<HTMLElement>('.overflow-list-menu')!
    track.style.columnGap = '8px'
    placeElement(root, () => ({ width: list.width }))
    placeElement(track, () => ({ width: list.width }))
    Object.defineProperty(track, 'clientWidth', { configurable: true, get: () => list.width })
    document.body.append(root)

    const controller = new OverflowListController({
      getOptions: () => ({ ...list.options, items: list.items }),
      onUpdate: () => draw(),
    })
    const entry = (label: string, width: () => number, className: string) => {
      const li = document.createElement('li')
      li.className = 'overflow-list-entry'
      const button = document.createElement('button')
      button.type = 'button'
      button.className = className
      button.textContent = label
      li.append(button)
      placeElement(li, () => ({ width: width() }))
      placeElement(button, () => ({ width: width() }))
      return li
    }
    const trigger = entry('+', () => 60, 'overflow-list-trigger')
    const draw = () => {
      const { visibleCount, menuOpen } = controller.state
      const hiddenCount = list.items.length - visibleCount
      const fromStart = list.options.collapseFrom === 'start'
      list.items.forEach((item, index) => {
        const li = track.querySelector<HTMLElement>(`[data-key="${item.key}"]`)!
        li.hidden = fromStart ? index < hiddenCount : index >= visibleCount
      })
      trigger.hidden = hiddenCount === 0
      menu.hidden = !menuOpen
    }
    const render = () => {
      track.replaceChildren(...list.items.map(item => {
        const old = track.querySelector<HTMLElement>(`[data-key="${item.key}"]`)
        if (old) return old
        const li = entry(item.label, () => list.widths.get(item.key) ?? 80, 'overflow-list-item')
        li.dataset.key = item.key
        li.dataset.overflowItem = ''
        return li
      }), trigger)
      draw()
    }
    render()
    controller.connect(root)
    return {
      list, root, track, menu, controller, render,
      shown: () => [...track.querySelectorAll<HTMLElement>('[data-overflow-item]:not([hidden])')].map(li => li.dataset.key),
      resizeTo(width: number) { list.width = width; observers.resize(track) },
    }
  }

  it('fits the items from the end that stays when it collapses from the start', () => {
    const view = renderList(['Home', 'A long folder name', 'File'], { collapseFrom: 'start' })
    view.list.widths = new Map([['Home', 70], ['A long folder name', 200], ['File', 100]])
    // File, the long name, and the button need 100 + 8 + 200 + 8 + 60 = 376.
    // Counted from the wrong end, Home and the long name would already fit in 346.
    view.resizeTo(375)
    expect(view.shown()).toEqual(['File'])
    view.resizeTo(376)
    expect(view.shown()).toEqual(['A long folder name', 'File'])
  })

  it('measures again when a late font changes the width of an item', () => {
    const view = renderList(['One', 'Two', 'Three'], {})
    view.resizeTo(256)
    expect(view.shown()).toEqual(['One', 'Two', 'Three'])
    view.list.widths.set('Three', 90)
    observers.resize(view.track.querySelector('[data-key="Three"]')!)
    expect(view.shown()).toEqual(['One', 'Two'])
  })

  it('settles after one update and gives the same answer on every later measurement', () => {
    const view = renderList(['One', 'Two', 'Three', 'Four', 'Five', 'Six'], {})
    const onUpdate = vi.fn()
    view.list.options = { onOverflowChange: onUpdate }
    view.resizeTo(300)
    expect(onUpdate).toHaveBeenCalledTimes(1)
    // Hiding items changes their sizes, so a browser reports them again.
    for (const child of view.track.children) observers.resize(child)
    observers.resize(view.track)
    expect(onUpdate).toHaveBeenCalledTimes(1)
  })

  it('keeps the count while its container is hidden', () => {
    const view = renderList(['One', 'Two', 'Three'], {})
    view.resizeTo(200)
    expect(view.shown()).toEqual(['One'])
    const onOverflowChange = vi.fn()
    view.list.options = { onOverflowChange }
    view.resizeTo(0)
    expect(view.shown()).toEqual(['One'])
    expect(onOverflowChange).not.toHaveBeenCalled()
  })

  it('reports a change of the hidden count when items are added behind the button', () => {
    const view = renderList(['One', 'Two', 'Three'], {})
    view.resizeTo(200)
    const onOverflowChange = vi.fn()
    view.list.options = { onOverflowChange }
    view.list.items = [...view.list.items, { key: 'Four', label: 'Four' }]
    view.render()
    view.controller.sync()
    expect(onOverflowChange).toHaveBeenCalledExactlyOnceWith({ visibleCount: 1, hiddenCount: 3, overflowed: true })
  })

  it('tells its owner when a smaller limit hides items', () => {
    const view = renderList(['One', 'Two', 'Three'], {})
    const onOverflowChange = vi.fn()
    view.list.options = { maxVisible: 1, onOverflowChange }
    view.controller.sync()
    expect(view.shown()).toEqual(['One'])
    expect(onOverflowChange).toHaveBeenCalledExactlyOnceWith({ visibleCount: 1, hiddenCount: 2, overflowed: true })
  })

  it('moves focus to the button when the focused item no longer fits', () => {
    const view = renderList(['One', 'Two', 'Three'], {})
    const last = view.track.querySelector<HTMLElement>('[data-key="Three"] button')!
    last.focus()
    view.resizeTo(200)
    // A browser drops focus from a hidden element, then reports the changed sizes.
    last.blur()
    observers.resize(view.track.querySelector('[data-key="Three"]')!)
    expect(document.activeElement).toBe(view.track.querySelector('.overflow-list-trigger'))
  })

  it('leaves focus alone when another part of the page has it', () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    const view = renderList(['One', 'Two', 'Three'], {})
    outside.focus()
    view.resizeTo(200)
    outside.blur()
    observers.resize(view.track.querySelector('[data-key="Three"]')!)
    expect(document.activeElement).toBe(document.body)
  })

  it('writes count texts that follow the grammar of the language', () => {
    expect(formatOverflowCount(1, overflowListLabels().overflowTriggerLabel)).toBe('Show 1 more item')
    expect(formatOverflowCount(3, overflowListLabels().overflowTriggerLabel)).toBe('Show 3 more items')
    const { overflowTriggerLabel } = overflowListLabels({ overflowTriggerLabel: count => `Ще ${count} ${count < 5 ? 'теми' : 'тем'}` })
    expect([2, 7].map(count => formatOverflowCount(count, overflowTriggerLabel))).toEqual(['Ще 2 теми', 'Ще 7 тем'])
  })

  it('stops observing and closes no menus after disconnect', () => {
    const view = renderList(['One', 'Two', 'Three'], {})
    view.resizeTo(200)
    view.controller.openMenu()
    view.controller.disconnect()
    expect(observers.observed()).toEqual([])
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(view.menu.hidden).toBe(false)
  })
})

describe('612 StickySection', () => {
  function renderSection({ scrollable }: { scrollable: boolean }) {
    const section = document.createElement('section')
    section.className = 'sticky-section'
    if (scrollable) section.dataset.scrollable = ''
    section.innerHTML = `
      <header class="sticky-section-header"><button type="button" id="in-header">Close</button></header>
      <div class="sticky-section-body"><button type="button" id="in-body">Edit</button></div>`
    document.body.append(section)
    const box = { target: { top: 20, height: 30 } }
    placeElement(section, () => ({ width: 400, height: 300 }))
    placeElement(section.querySelector('header')!, () => ({ width: 400, height: 48 }))
    const target = section.querySelector<HTMLElement>('#in-body')!
    placeElement(target, () => ({ width: 100, ...box.target }))
    section.scrollTop = 120
    const scrollSection = section.scrollTo = vi.fn()
    const scrollWindow = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const controller = new StickySectionController()
    controller.connect(section)
    return { section, target, box, controller, scrollSection, scrollWindow }
  }

  it('scrolls the page, not the section, when the bars stick to the page', () => {
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(500)
    const view = renderSection({ scrollable: false })
    view.target.focus()
    nextFrame()
    expect(view.scrollWindow).toHaveBeenCalledWith({ top: 500 - (48 + 8 - 20), behavior: 'instant' })
    expect(view.scrollSection).not.toHaveBeenCalled()
  })

  it('looks at the position after the browser has scrolled the focused control into view', () => {
    const view = renderSection({ scrollable: true })
    view.target.focus()
    view.box.target.top = 120
    nextFrame()
    expect(view.scrollSection).not.toHaveBeenCalled()
  })

  it('ignores focus in its own bars', () => {
    const view = renderSection({ scrollable: true })
    view.section.querySelector<HTMLElement>('#in-header')!.focus()
    nextFrame()
    expect(view.scrollSection).not.toHaveBeenCalled()
  })

  it('counts a footer that appears later and releases it when it goes away', async () => {
    const view = renderSection({ scrollable: true })
    expect(view.section.style.getPropertyValue('--sticky-footer-height')).toBe('0px')
    const footer = document.createElement('footer')
    footer.className = 'sticky-section-footer'
    placeElement(footer, () => ({ top: 260, width: 400, height: 40 }))
    view.section.append(footer)
    await Promise.resolve()
    expect(view.section.style.getPropertyValue('--sticky-footer-height')).toBe('40px')
    expect(observers.observed()).toContain(footer)
    footer.remove()
    await Promise.resolve()
    expect(view.section.style.getPropertyValue('--sticky-footer-height')).toBe('0px')
    expect(observers.observed()).not.toContain(footer)
  })

  it('does nothing after disconnect', () => {
    const view = renderSection({ scrollable: true })
    view.controller.disconnect()
    view.target.focus()
    nextFrame()
    expect(view.scrollSection).not.toHaveBeenCalled()
    expect(observers.observed()).toEqual([])
  })

  it('scrolls inside itself only with a usable maximum height', () => {
    expect(stickySectionScrolls({ maxHeight: 320 })).toBe(true)
    expect(stickySectionScrolls({ maxHeight: '50vh' })).toBe(true)
    expect(stickySectionScrolls({})).toBe(false)
  })
})

describe('613 Masonry', () => {
  it('gives a card that grows late a longer span and leaves the order alone', () => {
    const wall = document.createElement('div')
    wall.innerHTML = '<article id="a"></article><article id="b"></article>'
    document.body.append(wall)
    const [first, second] = [...wall.children] as [HTMLElement, HTMLElement]
    let imageHeight = 0
    placeElement(first, () => ({ width: 200, height: 40 + imageHeight }))
    placeElement(second, () => ({ width: 200, height: 90 }))
    const controller = new MasonryController()
    controller.connect(wall)
    expect(first.style.gridRowEnd).toBe('span 56')
    imageHeight = 120
    observers.resize(first)
    expect(first.style.gridRowEnd).toBe('span 176')
    expect([...wall.children]).toEqual([first, second])
    controller.disconnect()
    expect(observers.observed()).toEqual([])
  })
})

describe('614 SplitTabs', () => {
  it('uses the nearest preset for a number, so CSS can choose the form before a script runs', () => {
    expect(splitTabsPreset(700)).toBe('md')
    expect(splitTabsPreset(710)).toBe('lg')
    expect(splitTabsPreset('sm')).toBe('sm')
    expect(splitTabsPreset(undefined)).toBeUndefined()
  })

  it('finds the side with focus, but not inside a nested split', () => {
    const root = document.createElement('div')
    root.innerHTML = `
      <div class="split-tabs-panels">
        <div data-side="start"><div class="split-tabs-panels"><div data-side="end"><input id="nested"></div></div></div>
        <div data-side="end"><input id="plain"></div>
      </div>`
    document.body.append(root)
    expect(splitTabsFocusedSide(root)).toBeUndefined()
    root.querySelector<HTMLElement>('#plain')!.focus()
    expect(splitTabsFocusedSide(root)).toBe('end')
    root.querySelector<HTMLElement>('#nested')!.focus()
    expect(splitTabsFocusedSide(root)).toBe('start')
  })

  it('measures the content box like the container query does', () => {
    const root = document.createElement('div')
    root.style.padding = '0 20px'
    document.body.append(root)
    placeElement(root, () => ({ width: 660 }))
    const modes: string[] = []
    const stop = observeSplitTabsMode(root, () => 'md', mode => modes.push(mode))
    observers.resize(root, 620)
    expect(modes).toEqual(['tabs'])
    stop()
    expect(observers.observed()).toEqual([])
  })
})

describe('615 SnapRow', () => {
  /** Row of 200px cards with a 10px gap, 500px wide: two and a half cards are in view. */
  function renderRow(options: SnapRowOptions & { cards?: number; rtl?: boolean } = {}) {
    const { cards = 6, rtl = false, ...initial } = options
    const row = document.createElement('section')
    row.className = 'snap-row'
    row.dir = rtl ? 'rtl' : 'ltr'
    const track = document.createElement('div')
    track.tabIndex = 0
    row.append(track)
    document.body.append(row)
    const state = { options: initial, position: 0 }
    // The page places the row away from its own offset parent, which `offsetLeft` counts from.
    const addCard = (index: number) => {
      const card = document.createElement('div')
      card.innerHTML = '<button type="button">Open</button>'
      const offset = index * 210
      placeElement(card, () => ({ left: 300 + (rtl ? 500 - offset - 200 : offset), width: 200 }))
      track.append(card)
    }
    for (let index = 0; index < cards; index++) addCard(index)
    const limit = () => Math.max(0, track.children.length * 210 - 10 - 500)
    Object.defineProperties(track, {
      clientWidth: { configurable: true, get: () => 500 },
      scrollWidth: { configurable: true, get: () => limit() + 500 },
      scrollLeft: { configurable: true, get: () => rtl ? -state.position : state.position },
    })
    const scrollTo = vi.fn<(to: ScrollToOptions) => void>()
    track.scrollTo = scrollTo as unknown as typeof track.scrollTo
    const updates: number[] = []
    const controller = new SnapRowController({
      getOptions: () => state.options,
      onUpdate: next => updates.push(next.index),
    })
    controller.connect(track)
    return {
      track, state, controller, scrollTo, updates, addCard, limit,
      scroll(position: number) { state.position = position; track.dispatchEvent(new Event('scroll')) },
      settle(position: number) { state.position = position; track.dispatchEvent(new Event('scroll')); track.dispatchEvent(new Event('scrollend')) },
      press(key: string, target: HTMLElement = track, init: KeyboardEventInit = {}) {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
        target.dispatchEvent(event)
        return event
      },
    }
  }

  it.each([['ltr', false, 1], ['rtl', true, -1]] as const)('scrolls a card to the start edge in %s', (_, rtl, sign) => {
    const row = renderRow({ rtl })
    row.controller.goTo(2)
    expect(row.scrollTo).toHaveBeenLastCalledWith({ left: sign * 420, behavior: 'smooth' })
    row.settle(420)
    row.settle(210)
    expect(row.controller.state.index).toBe(1)
  })

  it('counts the space around a centred card', () => {
    const row = renderRow({ snapAlign: 'center' })
    row.controller.goTo(2)
    expect(row.scrollTo).toHaveBeenLastCalledWith({ left: 420 - 150, behavior: 'smooth' })
  })

  it('reports the last card at the end, where the last cards share one position', () => {
    const onIndexChange = vi.fn()
    const row = renderRow({ onIndexChange })
    row.settle(row.limit())
    expect(row.controller.state.index).toBe(5)
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(5)
  })

  it('moves the view with every press of the end buttons', () => {
    const row = renderRow()
    row.settle(row.limit())
    row.controller.step(-1)
    // Cards 4 and 5 are already in view at the end.
    expect(row.controller.state.index).toBe(3)
    row.settle(630)
    row.controller.step(1)
    expect(row.controller.state.index).toBe(5)
  })

  it('does not report the cards a programmatic scroll passes', () => {
    const onIndexChange = vi.fn()
    const row = renderRow({ onIndexChange })
    row.controller.goTo(3)
    row.scroll(100)
    row.scroll(400)
    row.settle(630)
    expect(row.controller.state.index).toBe(3)
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(3)
  })

  it('follows the reader who interrupts a programmatic scroll', () => {
    const row = renderRow()
    row.controller.goTo(3)
    row.scroll(200)
    row.track.dispatchEvent(new Event('wheel'))
    row.scroll(210)
    expect(row.controller.state.index).toBe(1)
  })

  it('starts at the default card without an animation', () => {
    const row = renderRow({ defaultIndex: 2 })
    expect(row.scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 420, behavior: 'instant' })
    expect(row.controller.state.index).toBe(2)
  })

  it('keeps the default card until the cards arrive', async () => {
    const onIndexChange = vi.fn()
    const row = renderRow({ defaultIndex: 2, cards: 0, onIndexChange })
    expect(row.controller.state.index).toBe(2)
    for (let index = 0; index < 5; index++) row.addCard(index)
    await Promise.resolve()
    expect(row.controller.state).toEqual({ index: 2, total: 5 })
    expect(row.scrollTo).toHaveBeenCalledWith({ left: 420, behavior: 'instant' })
    expect(onIndexChange).not.toHaveBeenCalled()
  })

  it('reports the new card when the active one is removed', async () => {
    const onIndexChange = vi.fn()
    const row = renderRow({ defaultIndex: 5, onIndexChange })
    row.track.lastElementChild!.remove()
    await Promise.resolve()
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(4)
  })

  it('asks a controlled owner once per swipe and accepts the answer without scrolling again', () => {
    const onIndexChange = vi.fn()
    const row = renderRow({ index: 0, onIndexChange })
    row.scroll(210)
    row.scroll(211)
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(1)
    row.state.options = { ...row.state.options, index: 1 }
    row.controller.syncControlled()
    row.settle(210)
    expect(row.controller.state.index).toBe(1)
    expect(row.scrollTo).not.toHaveBeenCalled()
  })

  it('returns to the card of a controlled owner that refuses a swipe', () => {
    const row = renderRow({ index: 0, onIndexChange: () => {} })
    row.settle(420)
    expect(row.controller.state.index).toBe(0)
    expect(row.scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 0, behavior: 'smooth' })
  })

  it('leaves keys to controls inside a card and to browser shortcuts', () => {
    const row = renderRow()
    const inside = row.press('ArrowRight', row.track.querySelector('button')!)
    const shortcut = row.press('ArrowLeft', row.track, { altKey: true })
    expect([inside.defaultPrevented, shortcut.defaultPrevented]).toEqual([false, false])
    expect(row.controller.state.index).toBe(0)
    expect(row.press('ArrowRight').defaultPrevented).toBe(true)
    expect(row.controller.state.index).toBe(1)
  })

  it('marks a row whose cards all fit, and stops observing on disconnect', async () => {
    const row = renderRow({ cards: 2 })
    expect(row.track.parentElement!.hasAttribute('data-static')).toBe(true)
    for (const index of [2, 3]) row.addCard(index)
    await Promise.resolve()
    expect(row.track.parentElement!.hasAttribute('data-static')).toBe(false)
    row.controller.disconnect()
    expect(observers.observed()).toEqual([])
    row.scroll(210)
    expect(row.controller.state.index).toBe(0)
  })
})

describe('616 AutoHideHeader', () => {
  function renderPage(options: { reduced?: boolean; delta?: number } = {}) {
    if (options.reduced) {
      vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
    }
    const scroller = document.createElement('div')
    scroller.style.overflowY = 'auto'
    scroller.innerHTML = '<header><button type="button">Menu</button></header><main><button type="button">Row</button></main>'
    document.body.append(scroller)
    const header = scroller.querySelector('header')!
    const row = scroller.querySelector<HTMLElement>('main button')!
    const at = { top: 10 }
    placeElement(scroller, () => ({ width: 400, height: 300 }))
    placeElement(header, () => ({ width: 400, height: 56 }))
    placeElement(row, () => ({ top: at.top, width: 100, height: 30 }))
    const scrollTo = scroller.scrollTo = vi.fn()
    const onHiddenChange = vi.fn()
    let target: HTMLElement | 'window' = scroller
    const controller = new AutoHideHeaderController(() => ({ scrollTarget: target, delta: options.delta, onHiddenChange }))
    controller.connect(header)
    return {
      scroller, header, row, at, scrollTo, onHiddenChange, controller,
      menu: header.querySelector('button')!,
      watchWindow() { target = 'window'; controller.sync() },
      scroll(top: number) { scroller.scrollTop = top; scroller.dispatchEvent(new Event('scroll')) },
    }
  }

  it('stays when focus leaves it and nothing scrolls, even when every pixel counts', () => {
    const page = renderPage({ delta: 0 })
    page.scroll(200)
    expect(page.controller.hidden).toBe(true)
    page.menu.focus()
    expect(page.controller.hidden).toBe(false)
    page.menu.blur()
    expect(page.controller.hidden).toBe(false)
    page.scroll(260)
    expect(page.controller.hidden).toBe(true)
  })

  it('moves a focused control out from under the visible header', () => {
    const page = renderPage()
    page.scroll(200)
    page.scroll(100)
    page.row.focus()
    nextFrame()
    expect(page.scrollTo).toHaveBeenCalledWith({ top: 100 - (56 + 8 - 10), behavior: 'instant' })
  })

  it('does not scroll for a header that is out of the way', () => {
    const page = renderPage()
    page.scroll(200)
    page.row.focus()
    nextFrame()
    expect(page.scrollTo).not.toHaveBeenCalled()
  })

  it('never hides with reduced motion', () => {
    const page = renderPage({ reduced: true })
    page.scroll(900)
    expect(page.controller.hidden).toBe(false)
  })

  it('reports that it is shown again when it starts to follow another container', () => {
    const page = renderPage()
    page.scroll(200)
    page.watchWindow()
    expect(page.controller.hidden).toBe(false)
    expect(page.onHiddenChange).toHaveBeenLastCalledWith(false)
    page.scroll(400)
    expect(page.controller.hidden).toBe(false)
  })
})
