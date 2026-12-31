import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ContainerBreakpoint, OverflowListItem, SplitSide } from '../src/index.js'
import { installFakeResizeObserver, placeElement } from '../src/__tests__/fake-layout.js'

/** Props that change while the composition stays mounted. */
export interface LayoutGroupProps {
  overflowItems: readonly OverflowListItem[]
  visibilityMinWidth: number
  masonryRowUnit: number
  splitBreakpoint: ContainerBreakpoint | number
  snapGap: number
  snapIndex: number | undefined
}

export interface LayoutGroupHarness {
  update(props: Partial<LayoutGroupProps>): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export interface LayoutGroupCallbacks {
  onOverflowSelect: (key: string, item: OverflowListItem) => void
  onSplitChange: (side: SplitSide) => void
  onSnapChange: (index: number) => void
  onHeaderHiddenChange: (hidden: boolean) => void
}

export const LAYOUT_GROUP_OVERFLOW_ITEMS: readonly OverflowListItem[] = [
  { key: 'design', label: 'Design' },
  { key: 'accessibility', label: 'Accessibility' },
  { key: 'tokens', label: 'Токени' },
  { key: 'locked', label: 'Archived', disabled: true },
  { key: 'layout', label: 'Макет' },
]

export const LAYOUT_GROUP_PROPS: LayoutGroupProps = {
  overflowItems: LAYOUT_GROUP_OVERFLOW_ITEMS,
  visibilityMinWidth: 500,
  masonryRowUnit: 1,
  splitBreakpoint: 'md',
  snapGap: 12,
  snapIndex: undefined,
}

/**
 * Shared cross-adapter contract covering items 610-618:
 *
 * Mount this composition using the adapter's own components. `update` changes the LAYOUT_GROUP_PROPS values in place:
 * 1. OverflowList: label="Topics" items=overflowItems maxVisible=2 onSelect=onOverflowSelect
 * 2. ContainerVisibility (preset): above="md" -> contains <span id="cv-preset">Wide preset</span>
 * 3. ContainerVisibility (custom): minWidth=visibilityMinWidth -> contains <span id="cv-custom">Custom threshold</span>
 * 4. StickySection: label="Syllabus" maxHeight=260 scrollMargin=8 bordered, header="Course header",
 *    body contains <button id="sticky-body-btn" type="button">Focus me</button>, footer="Course footer"
 * 5. Masonry: columns=3 gap=16 rowUnit=masonryRowUnit containing 3 <article data-card="1|2|3"> each with <button type="button">Card 1|2|3</button>
 * 6. SplitTabs: startLabel="Editor" endLabel="Preview" label="Workspace" defaultActiveSide="start"
 *    breakpoint=splitBreakpoint onActiveSideChange=onSplitChange, start panel contains <input id="split-input-start" />,
 *    end panel contains <input id="split-input-end" />
 * 7. SnapRow: label="Featured courses" itemWidth=240 gap=snapGap index=snapIndex onIndexChange=onSnapChange containing 4 cards
 * 8. AutoHideHeader: inside a scrollable container <div id="auto-hide-scroller" style="overflow-y:auto;height:200px">,
 *    scrollTarget="nearest" threshold=40 delta=8 bordered onHiddenChange=onHeaderHiddenChange,
 *    containing <button id="auto-hide-action" type="button">Menu</button>
 * 9. Text: as="span" size="lg" weight="semibold" tone="primary" clamp=2 -> "Body copy", and a Text: as="label" for="split-input-start" -> "Draft"
 * 10. Heading: level=3 size="3xl" -> "Visual display heading", and a second Heading: level=2 -> "Default h2"
 * 11. VisuallyHidden (default): -> "Screen reader status"
 * 12. VisuallyHidden (focusable): focusable -> <a id="vh-skip" href="#main">Skip to content</a>
 */
export function layoutGroupContract(
  name: string,
  mount: (host: HTMLElement, callbacks: LayoutGroupCallbacks) => LayoutGroupHarness | Promise<LayoutGroupHarness>,
) {
  describe(`${name} layout group (610-618)`, () => {
    let host: HTMLElement
    let app: LayoutGroupHarness
    let mounted: boolean
    let observers: ReturnType<typeof installFakeResizeObserver>
    let frames: FrameRequestCallback[]
    const onOverflowSelect = vi.fn()
    const onSplitChange = vi.fn()
    const onSnapChange = vi.fn()
    const onHeaderHiddenChange = vi.fn()

    const get = <T extends HTMLElement = HTMLElement>(selector: string) => {
      const node = host.querySelector<T>(selector)
      if (!node) throw new Error(`${name} did not render ${selector}`)
      return node
    }

    const unmount = async () => {
      if (mounted) await app.destroy()
      mounted = false
    }
    /** Give the element a width and report it the way a browser does. */
    const resize = async (element: HTMLElement, width: number) => {
      placeElement(element, () => ({ width }))
      Object.defineProperty(element, 'clientWidth', { configurable: true, get: () => width })
      observers.resize(element, width)
      await app.flush()
    }
    const press = (element: HTMLElement, key: string) => {
      element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    }

    beforeEach(async () => {
      observers = installFakeResizeObserver()
      frames = []
      onOverflowSelect.mockClear()
      onSplitChange.mockClear()
      onSnapChange.mockClear()
      onHeaderHiddenChange.mockClear()
      host = document.createElement('div')
      document.body.append(host)
      app = await mount(host, {
        onOverflowSelect,
        onSplitChange,
        onSnapChange,
        onHeaderHiddenChange,
      })
      mounted = true
      await app.flush()
    })

    afterEach(async () => {
      await unmount()
      document.body.replaceChildren()
      vi.unstubAllGlobals()
      vi.restoreAllMocks()
    })

    it('610 OverflowList collapses hidden items into "+3" with an accessible keyboard menu', async () => {
      const list = get('.overflow-list')
      // A name on an element without a role is not read out, so the list itself carries it.
      expect(get('ul.overflow-list-track').getAttribute('aria-label')).toBe('Topics')

      const visibleButtons = [...list.querySelectorAll<HTMLElement>('.overflow-list-entry:not([hidden]) .overflow-list-item')]
      expect(visibleButtons.map(el => el.textContent?.trim())).toEqual(['Design', 'Accessibility'])

      const trigger = get<HTMLButtonElement>('.overflow-list-trigger')
      expect(trigger.type).toBe('button')
      expect(trigger.hidden).toBe(false)
      expect(trigger.textContent?.trim()).toBe('+3')
      expect(trigger.getAttribute('aria-haspopup')).toBe('menu')
      expect(trigger.getAttribute('aria-expanded')).toBe('false')

      // Open overflow menu
      trigger.click()
      await app.flush()
      await Promise.resolve()
      expect(trigger.getAttribute('aria-expanded')).toBe('true')

      const menu = get<HTMLElement>('.overflow-list-menu')
      expect(menu.hidden).toBe(false)
      expect(menu.getAttribute('role')).toBe('menu')
      const menuItems = [...menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')]
      expect(menuItems.map(el => el.textContent?.trim())).toEqual(['Токени', 'Archived', 'Макет'])
      expect(menuItems[1]!.disabled).toBe(true)

      // Keyboard ArrowDown skips disabled item
      menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
      await app.flush()
      expect(document.activeElement).toBe(menuItems[2])

      // Selecting menu item fires callback and closes menu
      menuItems[2]!.click()
      await app.flush()
      expect(onOverflowSelect).toHaveBeenCalledWith('layout', LAYOUT_GROUP_OVERFLOW_ITEMS[4])
      expect(menu.hidden).toBe(true)

      // Reopen and close with Escape restores focus to trigger
      trigger.click()
      await app.flush()
      await Promise.resolve()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      await app.flush()
      await Promise.resolve()
      expect(menu.hidden).toBe(true)
      expect(document.activeElement).toBe(trigger)

      // Visible item click also fires callback
      visibleButtons[0]!.click()
      await app.flush()
      expect(onOverflowSelect).toHaveBeenCalledWith('design', LAYOUT_GROUP_OVERFLOW_ITEMS[0])
    })

    it('610 OverflowList fits the items to the width and follows new items', async () => {
      const track = get('.overflow-list-track')
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        const width = this.closest('[hidden]') ? 0 : this.matches('[data-overflow-item]') ? 100 : this.matches('.overflow-list-trigger') ? 40 : 0
        return new DOMRect(0, 0, width, 0)
      })
      const shown = () => [...track.querySelectorAll('.overflow-list-entry:not([hidden]) .overflow-list-item')].map(el => el.textContent?.trim())
      // One item and the button need 100 + 8 + 40.
      await resize(track, 200)
      expect(shown()).toEqual(['Design'])
      const trigger = get('.overflow-list-trigger')
      expect(trigger.textContent?.trim()).toBe('+4')
      expect(trigger.getAttribute('aria-label')).toBe('Show 4 more items')

      // The new items are measured once they are rendered, without waiting for a resize.
      await app.update({ overflowItems: LAYOUT_GROUP_OVERFLOW_ITEMS.slice(1, 3) })
      await app.flush()
      expect(shown()).toEqual(['Accessibility'])
      expect(trigger.getAttribute('aria-label')).toBe('Show 1 more item')
      await resize(track, 400)
      expect(shown()).toEqual(['Accessibility', 'Токени'])
      expect(trigger.closest('[hidden]')).not.toBeNull()
    })

    it('611 ContainerVisibility hides custom-range content from everyone below its width', async () => {
      const content = get('#cv-custom').closest<HTMLElement>('.container-visibility-content')!
      const box = content.closest<HTMLElement>('.container-visibility')!
      await resize(box, 499)
      expect(content.hidden).toBe(true)
      await resize(box, 500)
      expect(content.hidden).toBe(false)
      expect(host.querySelectorAll('#cv-custom')).toHaveLength(1)
      // A new range applies at the same width.
      await app.update({ visibilityMinWidth: 600 })
      await app.flush()
      expect(content.hidden).toBe(true)
    })

    it('611 ContainerVisibility exposes CSS container query attributes and marks a custom range', async () => {
      const boxes = host.querySelectorAll<HTMLElement>('.container-visibility')
      expect(boxes.length).toBeGreaterThanOrEqual(2)
      expect(boxes[0]!.dataset.above).toBe('md')
      expect(boxes[0]!.querySelector('#cv-preset')?.textContent?.trim()).toBe('Wide preset')

      const customBox = boxes[1]!
      expect(customBox.hasAttribute('data-custom-range')).toBe(true)
      const content = customBox.querySelector<HTMLElement>('.container-visibility-content')!
      expect(content.querySelector('#cv-custom')?.textContent?.trim()).toBe('Custom threshold')
    })

    it('612 StickySection renders semantic sticky bars and scrolls focused body content clear of them', () => {
      const section = get<HTMLElement>('section.sticky-section')
      expect(section.getAttribute('aria-label')).toBe('Syllabus')
      expect(section.hasAttribute('data-bordered')).toBe(true)
      expect(section.style.getPropertyValue('--sticky-section-max-height')).toBe('260px')
      expect(section.style.getPropertyValue('--sticky-scroll-margin')).toBe('8px')

      const header = get<HTMLElement>('header.sticky-section-header')
      const footer = get<HTMLElement>('footer.sticky-section-footer')
      const button = get<HTMLButtonElement>('#sticky-body-btn')
      expect(header.textContent?.trim()).toBe('Course header')
      expect(footer.textContent?.trim()).toBe('Course footer')

      vi.spyOn(section, 'getBoundingClientRect').mockReturnValue({
        top: 0, bottom: 260, height: 260, left: 0, right: 400, width: 400, x: 0, y: 0, toJSON: () => ({}),
      })
      vi.spyOn(header, 'getBoundingClientRect').mockReturnValue({
        top: 0, bottom: 44, height: 44, left: 0, right: 400, width: 400, x: 0, y: 0, toJSON: () => ({}),
      })
      vi.spyOn(footer, 'getBoundingClientRect').mockReturnValue({
        top: 216, bottom: 260, height: 44, left: 0, right: 400, width: 400, x: 0, y: 216, toJSON: () => ({}),
      })
      vi.spyOn(button, 'getBoundingClientRect').mockReturnValue({
        top: 10, bottom: 36, height: 26, left: 0, right: 100, width: 100, x: 0, y: 10, toJSON: () => ({}),
      })
      expect(section.hasAttribute('data-scrollable')).toBe(true)
      section.scrollTop = 100
      const scrollTo = vi.fn()
      section.scrollTo = scrollTo

      vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => frames.push(callback))
      button.focus()
      frames.splice(0).forEach(run => run(0))
      expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 58 }))
    })

    it('613 Masonry maps grid props and keeps exact DOM and Tab order of cards', () => {
      const masonry = get<HTMLElement>('.masonry')
      expect(masonry.style.getPropertyValue('--masonry-columns')).toBe('3')
      expect(masonry.style.getPropertyValue('--masonry-gap')).toBe('16px')
      const cards = [...masonry.querySelectorAll<HTMLElement>('[data-card]')]
      expect(cards.map(c => c.dataset.card)).toEqual(['1', '2', '3'])
      const buttons = [...masonry.querySelectorAll<HTMLButtonElement>('button')]
      expect(buttons.map(b => b.textContent?.trim())).toEqual(['Card 1', 'Card 2', 'Card 3'])
    })

    it('613 Masonry measures again when a prop changes', async () => {
      const masonry = get('.masonry')
      const cards = [...masonry.querySelectorAll<HTMLElement>('[data-card]')]
      for (const card of cards) placeElement(card, () => ({ width: 200, height: 100 }))
      observers.resize(cards[0]!)
      expect(cards.map(card => card.style.gridRowEnd)).toEqual(['span 116', 'span 116', 'span 116'])
      await app.update({ masonryRowUnit: 4 })
      await app.flush()
      expect(cards.map(card => card.style.gridRowEnd)).toEqual(['span 29', 'span 29', 'span 29'])
      expect(masonry.style.getPropertyValue('--masonry-row-unit')).toBe('4px')
    })

    it('614 SplitTabs changes roles with the width and keeps the field in use on screen', async () => {
      const root = get('.split-tabs')
      const [start, end] = [...root.querySelectorAll<HTMLElement>('.split-tabs-panel')] as [HTMLElement, HTMLElement]
      const field = get<HTMLInputElement>('#split-input-end')
      await resize(root, 800)
      expect([start, end].map(panel => [panel.getAttribute('role'), panel.getAttribute('aria-label'), panel.hidden]))
        .toEqual([['region', 'Editor', false], ['region', 'Preview', false]])

      field.focus()
      field.value = 'Half a sen'
      await resize(root, 500)
      expect(root.dataset.mode).toBe('tabs')
      expect([start, end].map(panel => [panel.getAttribute('role'), panel.getAttribute('aria-label'), panel.hidden]))
        .toEqual([['tabpanel', null, true], ['tabpanel', null, false]])
      const tabs = [...root.querySelectorAll<HTMLElement>('[role="tab"]')]
      expect(tabs.map(tab => [tab.getAttribute('aria-selected'), tab.tabIndex])).toEqual([['false', -1], ['true', 0]])
      expect([start, end].map(panel => panel.getAttribute('aria-labelledby'))).toEqual(tabs.map(tab => tab.id))
      expect(onSplitChange).toHaveBeenCalledExactlyOnceWith('end')
      expect(document.activeElement).toBe(field)
      expect(get<HTMLInputElement>('#split-input-end')).toBe(field)
      expect(field.value).toBe('Half a sen')

      // A new breakpoint applies at the same width.
      await app.update({ splitBreakpoint: 450 })
      await app.flush()
      expect(root.dataset).toMatchObject({ mode: 'split', breakpoint: 'sm' })
      expect(start.hidden).toBe(false)
    })

    it('614 SplitTabs switches tabs via pointer and keyboard while keeping both sides mounted with state', async () => {
      const root = get<HTMLElement>('.split-tabs')
      const tablist = root.querySelector<HTMLElement>('[role="tablist"]')!
      expect(tablist.getAttribute('aria-label')).toBe('Workspace')
      const tabs = [...tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
      expect(tabs.map(t => t.textContent?.trim())).toEqual(['Editor', 'Preview'])
      expect(tabs[0]!.getAttribute('aria-selected')).toBe('true')
      expect(tabs[1]!.getAttribute('aria-selected')).toBe('false')

      const startInput = get<HTMLInputElement>('#split-input-start')
      const endInput = get<HTMLInputElement>('#split-input-end')
      startInput.value = 'Draft note'

      // Click second tab
      tabs[1]!.click()
      await app.flush()
      expect(onSplitChange).toHaveBeenCalledWith('end')
      expect(tabs[1]!.getAttribute('aria-selected')).toBe('true')
      endInput.value = 'Preview filter'

      // Keyboard Home switches back to start
      tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
      await app.flush()
      expect(onSplitChange).toHaveBeenCalledWith('start')
      expect(tabs[0]!.getAttribute('aria-selected')).toBe('true')

      // Both inputs remained mounted and retained their exact values!
      expect(get<HTMLInputElement>('#split-input-start').value).toBe('Draft note')
      expect(get<HTMLInputElement>('#split-input-end').value).toBe('Preview filter')
    })

    it('615 SnapRow navigates cards via buttons, dots, and keyboard with visible position', async () => {
      const region = get<HTMLElement>('.snap-row')
      expect(region.getAttribute('aria-label')).toBe('Featured courses')
      const track = get<HTMLElement>('.snap-row-track')
      expect(track.tabIndex).toBe(0)
      expect([track.getAttribute('role'), track.getAttribute('aria-label')]).toEqual(['group', 'Featured courses'])
      expect(track.style.getPropertyValue('--snap-item-width')).toBe('240px')
      expect(track.style.getPropertyValue('--snap-gap')).toBe('12px')

      const position = get<HTMLElement>('.snap-row-position')
      expect(position.textContent?.trim()).toBe('1 / 4')

      const [prevBtn, nextBtn] = region.querySelectorAll<HTMLButtonElement>('.snap-row-button')
      const ends = () => [prevBtn!, nextBtn!].map(button => button.getAttribute('aria-disabled'))
      expect(ends()).toEqual(['true', 'false'])

      nextBtn!.click()
      await app.flush()
      expect(position.textContent?.trim()).toBe('2 / 4')
      expect(onSnapChange).toHaveBeenCalledWith(1)
      expect(ends()).toEqual(['false', 'false'])

      // Keyboard End jumps to last card
      track.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
      await app.flush()
      expect(position.textContent?.trim()).toBe('4 / 4')
      // The button keeps focus at the end, so a keyboard user does not start over.
      nextBtn!.focus()
      expect(document.activeElement).toBe(nextBtn)
      nextBtn!.click()
      await app.flush()
      expect(ends()).toEqual(['false', 'true'])
      expect(position.textContent?.trim()).toBe('4 / 4')
      expect(onSnapChange).toHaveBeenCalledWith(3)

      // Dot click returns to first card
      const dots = region.querySelectorAll<HTMLButtonElement>('.snap-row-dot')
      expect(dots).toHaveLength(4)
      expect(dots[3]!.getAttribute('aria-current')).toBe('true')
      dots[0]!.click()
      await app.flush()
      expect(position.textContent?.trim()).toBe('1 / 4')
      expect(dots[0]!.getAttribute('aria-current')).toBe('true')
    })

    it('615 SnapRow keeps its card when another prop changes and follows a controlled index', async () => {
      const position = get('.snap-row-position')
      const track = get('.snap-row-track')
      const scrollTo = track.scrollTo = vi.fn()
      Object.defineProperties(track, {
        clientWidth: { configurable: true, get: () => 300 },
        scrollWidth: { configurable: true, get: () => 996 },
      })
      ;[...track.children].forEach((card, index) => placeElement(card as HTMLElement, () => ({ left: index * 252, width: 240 })))
      press(track, 'ArrowRight')
      await app.flush()
      await app.update({ snapGap: 20 })
      await app.flush()
      expect(track.style.getPropertyValue('--snap-gap')).toBe('20px')
      expect(position.textContent?.trim()).toBe('2 / 4')

      scrollTo.mockClear()
      onSnapChange.mockClear()
      await app.update({ snapIndex: 2 })
      await app.flush()
      expect(position.textContent?.trim()).toBe('3 / 4')
      expect(scrollTo).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ left: 504 }))
      expect(onSnapChange).not.toHaveBeenCalled()

      // The owner decides: a request alone moves nothing.
      press(track, 'Home')
      await app.flush()
      expect(onSnapChange).toHaveBeenCalledExactlyOnceWith(0)
      expect(position.textContent?.trim()).toBe('3 / 4')
    })

    it('658 SnapRow shows each card at once and speaks only the last one of a quick series', async () => {
      const position = get('.snap-row-position')
      const track = get('.snap-row-track')
      const spoken = () => document.querySelector('[data-um-announcer="polite"]')?.textContent
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      try {
        expect(position.getAttribute('aria-live')).toBe('off')
        press(track, 'ArrowRight')
        vi.advanceTimersByTime(100)
        expect(spoken()).toBe('2 / 4')
        press(track, 'ArrowRight')
        press(track, 'End')
        vi.advanceTimersByTime(900)
        expect(spoken()).toBe('')
        vi.advanceTimersByTime(200)
        expect(spoken()).toBe('4 / 4')
      } finally {
        vi.useRealTimers()
      }
      await app.flush()
      expect(position.textContent?.trim()).toBe('4 / 4')
      await unmount()
      expect(document.querySelector('[data-um-announcer]')).toBeNull()
    })

    it('releases every observer and listener on unmount', async () => {
      const scroller = get('#auto-hide-scroller')
      const track = get('.snap-row-track')
      const body = get('#sticky-body-btn')
      expect(observers.observed().length).toBeGreaterThan(0)
      await unmount()
      expect(observers.observed()).toEqual([])

      const frame = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1)
      scroller.scrollTop = 300
      scroller.dispatchEvent(new Event('scroll'))
      press(track, 'End')
      body.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
      expect(onHeaderHiddenChange).not.toHaveBeenCalled()
      expect(onSnapChange).not.toHaveBeenCalled()
      expect(frame).not.toHaveBeenCalled()
    })

    it('616 AutoHideHeader hides on scroll down, shows on scroll up and on focus', async () => {
      const scroller = get<HTMLElement>('#auto-hide-scroller')
      const header = get<HTMLElement>('header.auto-hide-header')
      const action = get<HTMLButtonElement>('#auto-hide-action')
      expect(header.hasAttribute('data-bordered')).toBe(true)
      expect(header.dataset.hidden).toBeUndefined()

      // Scroll down past threshold -> hides
      scroller.scrollTop = 120
      scroller.dispatchEvent(new Event('scroll'))
      await app.flush()
      expect(header.dataset.hidden).toBe('true')
      expect(onHeaderHiddenChange).toHaveBeenCalledWith(true)

      // Focus inside -> reveals immediately
      action.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
      await app.flush()
      expect(header.dataset.hidden).toBeUndefined()
      expect(onHeaderHiddenChange).toHaveBeenCalledWith(false)

      // Blur and scroll further down -> hides again
      action.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }))
      scroller.scrollTop = 220
      scroller.dispatchEvent(new Event('scroll'))
      await app.flush()
      expect(header.dataset.hidden).toBe('true')

      // Scroll up -> reveals
      scroller.scrollTop = 160
      scroller.dispatchEvent(new Event('scroll'))
      await app.flush()
      expect(header.dataset.hidden).toBeUndefined()
    })

    it('617 Text and Heading share one size scale with semantic level decoupled from visual look', () => {
      const text = get<HTMLElement>('span.typography-text')
      expect(text.textContent?.trim()).toBe('Body copy')
      expect(text.dataset).toMatchObject({ size: 'lg', weight: 'semibold', tone: 'primary' })
      expect(text.hasAttribute('data-clamp')).toBe(true)
      expect(text.style.getPropertyValue('--typography-clamp')).toBe('2')

      const label = get<HTMLLabelElement>('label.typography-text')
      expect(label.htmlFor).toBe('split-input-start')

      const h3 = get<HTMLElement>('h3.typography-heading')
      expect(h3.textContent?.trim()).toBe('Visual display heading')
      expect(h3.dataset.size).toBe('3xl')

      const h2 = get<HTMLElement>('h2.typography-heading')
      expect(h2.textContent?.trim()).toBe('Default h2')
      expect(h2.dataset.size).toBe('2xl')
    })

    it('618 VisuallyHidden hides screen-reader text and supports optional focusable reveal', () => {
      const nodes = [...host.querySelectorAll<HTMLElement>('.visually-hidden')]
      expect(nodes.length).toBeGreaterThanOrEqual(2)
      const [plain, focusable] = nodes
      expect(plain!.textContent?.trim()).toBe('Screen reader status')
      expect(plain!.hasAttribute('data-focusable')).toBe(false)
      expect(focusable!.hasAttribute('data-focusable')).toBe(true)
      const skip = focusable!.querySelector<HTMLAnchorElement>('#vh-skip')
      expect(skip?.getAttribute('href')).toBe('#main')
      expect(skip?.textContent?.trim()).toBe('Skip to content')
    })
  })
}
