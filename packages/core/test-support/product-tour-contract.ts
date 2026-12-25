import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FeatureHintOptions, ProductTourOptions, TourStep } from '../src/product-tour.js'

export interface ProductTourHarness<Props> {
  /** Replaces every prop, the way an owner re-renders. */
  update(props: Props): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}
type Mount<Props> = (host: HTMLElement, props: Props) => ProductTourHarness<Props> | Promise<ProductTourHarness<Props>>

const steps: TourStep[] = [
  { target: '#search', title: 'Пошук', content: 'Знайдіть курс за назвою.' },
  { target: '#filters', title: 'Filters' },
  { target: () => document.getElementById('create'), title: 'Create', content: 'Add a course.' },
]

export function productTourContract(name: string, mountTour: Mount<ProductTourOptions>, mountHint: Mount<FeatureHintOptions>) {
  describe(`${name} product tour`, () => {
    let page: HTMLElement
    let host: HTMLElement
    let opener: HTMLButtonElement
    let app: { flush(): void | Promise<void>; destroy(): void | Promise<void> } | undefined
    let frames: FrameRequestCallback[]
    let showPopover: ReturnType<typeof vi.fn>
    let hidePopover: ReturnType<typeof vi.fn>
    const scrollIntoView = vi.fn()

    const root = () => host.querySelector<HTMLElement>('.product-tour')!
    const card = () => host.querySelector<HTMLElement>('.product-tour-card')!
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`[data-tour-action="${action}"]`)!
    const text = (part: string) => host.querySelector(`.product-tour-${part}`)!.textContent!.trim()
    const settle = async () => {
      for (let turn = 0; turn < 3; turn++) await app!.flush()
    }
    const click = async (action: string) => {
      button(action).focus()
      button(action).click()
      await settle()
    }
    const escape = async (target: EventTarget = document.body) => {
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      target.dispatchEvent(event)
      await settle()
      return event
    }
    const relayout = async () => {
      for (const frame of frames.splice(0)) frame(0)
      await settle()
    }

    /** An owner that accepts every request, like `open={open} onOpenChange={setOpen}`. */
    async function own<Props extends { open?: boolean; onOpenChange?: (open: boolean) => void }>(mount: Mount<Props>, initial: Props) {
      let props = { ...initial }
      let answer: { open: boolean } | undefined
      const onOpenChange = vi.fn((open: boolean) => { answer = { open } })
      const harness = await mount(host, { ...props, onOpenChange })
      const set = (change: Partial<Props>) => {
        props = { ...props, ...change }
        return harness.update({ ...props, onOpenChange })
      }
      app = {
        flush: async () => {
          await harness.flush()
          if (!answer) return
          const change = answer as Partial<Props>
          answer = undefined
          await set(change)
          await harness.flush()
        },
        destroy: () => harness.destroy(),
      }
      await settle()
      return { onOpenChange, set: async (change: Partial<Props>) => { await set(change); await settle() } }
    }

    beforeEach(() => {
      frames = []
      // jsdom knows that a closed popover is not rendered, but has no way to open one.
      showPopover = vi.fn(function (this: HTMLElement) { this.style.display = 'block' })
      hidePopover = vi.fn(function (this: HTMLElement) { this.style.display = '' })
      Object.defineProperties(HTMLElement.prototype, {
        showPopover: { configurable: true, value: showPopover },
        hidePopover: { configurable: true, value: hidePopover },
        scrollIntoView: { configurable: true, value: scrollIntoView },
      })
      vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
      vi.stubGlobal('cancelAnimationFrame', (id: number) => { frames[id - 1] = () => {} })
      // jsdom has no layout. `hidden` stands for every way an element can be without a box.
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        const size = this.closest('[hidden]') ? 0 : 40
        return { x: 100, y: 100, left: 100, top: 100, width: size, height: size, right: 100 + size, bottom: 100 + size, toJSON() {} }
      })
      page = document.createElement('main')
      page.innerHTML = '<button id="opener">Start</button><input id="search"><button id="filters">Filters</button><button id="create">Create</button>'
      host = document.createElement('div')
      document.body.append(page, host)
      opener = page.querySelector('#opener')!
      opener.focus()
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      for (const method of ['showPopover', 'hidePopover', 'scrollIntoView']) Reflect.deleteProperty(HTMLElement.prototype, method)
      scrollIntoView.mockClear()
      vi.unstubAllGlobals()
      vi.restoreAllMocks()
      document.body.replaceChildren()
    })

    it('stays closed on load and starts only when the owner opens it', async () => {
      const tour = await own(mountTour, { steps })
      expect(root().hidden).toBe(true)
      expect(showPopover).not.toHaveBeenCalled()
      expect(document.activeElement).toBe(opener)
      await tour.set({ open: true })
      expect(root().hidden).toBe(false)
      expect(showPopover).toHaveBeenCalledOnce()
      expect(scrollIntoView.mock.contexts).toEqual([page.querySelector('#search')])
      expect(document.activeElement).toBe(card())
      expect(card().getAttribute('role')).toBe('dialog')
      expect(card().hasAttribute('aria-modal')).toBe(false)
      const referenced = (attribute: string) => card().getAttribute(attribute)!.split(' ').map(id => document.getElementById(id)!.textContent)
      expect(referenced('aria-labelledby')).toEqual(['Пошук'])
      expect(referenced('aria-describedby')).toEqual(['Step 1 of 3', 'Знайдіть курс за назвою.'])
    })

    it('walks through the steps, keeps focus on a visible button and reports completion once', async () => {
      const onStepChange = vi.fn()
      const onEnd = vi.fn()
      await own(mountTour, { steps, open: true, version: '2026-12', onStepChange, onEnd })
      expect(button('previous').hidden).toBe(true)
      await click('next')
      expect(text('title')).toBe('Filters')
      expect(document.activeElement).toBe(button('next'))
      await click('previous')
      expect(text('progress')).toBe('Step 1 of 3')
      expect(document.activeElement).toBe(button('next'))
      await click('next')
      await click('next')
      expect(button('skip').hidden).toBe(true)
      expect(button('next').textContent!.trim()).toBe('Done')
      expect(onStepChange.mock.calls.map(([index]) => index)).toEqual([0, 1, 0, 1, 2])
      await click('next')
      expect(root().hidden).toBe(true)
      expect(hidePopover).toHaveBeenCalled()
      expect(document.activeElement).toBe(opener)
      expect(onEnd.mock.calls).toEqual([[{ reason: 'completed', version: '2026-12', index: 2 }]])
    })

    it('skips missing and hidden elements and leaves them out of the count', async () => {
      page.querySelector<HTMLElement>('#search')!.hidden = true
      const onEnd = vi.fn()
      await own(mountTour, { steps: [...steps, { target: '#absent', title: 'Absent' }], open: true, onEnd })
      expect(text('title')).toBe('Filters')
      expect(text('progress')).toBe('Step 1 of 2')
      await click('next')
      expect(text('title')).toBe('Create')
      await click('next')
      expect(onEnd).toHaveBeenCalledWith({ reason: 'completed', version: undefined, index: 2 })
    })

    it('moves on when the current element disappears and ends when none is left', async () => {
      const onEnd = vi.fn()
      await own(mountTour, { steps, open: true, onEnd })
      page.querySelector('#search')!.remove()
      await relayout()
      expect(text('title')).toBe('Filters')
      page.querySelector('#filters')!.remove()
      page.querySelector('#create')!.remove()
      await relayout()
      expect(root().hidden).toBe(true)
      expect(onEnd).toHaveBeenCalledOnce()
      expect(onEnd.mock.calls[0]![0].reason).toBe('missing')
    })

    it('ends with "missing" when no step can be shown', async () => {
      const onEnd = vi.fn()
      const { onOpenChange } = await own(mountTour, { steps: [{ target: '#absent', title: 'Absent' }], open: true, version: 'a', onEnd })
      expect(onOpenChange).toHaveBeenCalledWith(false)
      expect(showPopover).not.toHaveBeenCalled()
      expect(onEnd.mock.calls).toEqual([[{ reason: 'missing', version: 'a', index: -1 }]])
    })

    it('leaves Escape alone while nothing is shown and appears once an element arrives', async () => {
      const onOpenChange = vi.fn(() => false)
      const props: ProductTourOptions = { steps: [{ target: '#late', title: 'Late' }], open: true, onOpenChange }
      app = await mountTour(host, props)
      await settle()
      expect((await escape()).defaultPrevented).toBe(false)
      page.insertAdjacentHTML('beforeend', '<button id="late">Late</button>')
      await relayout()
      expect(root().hidden).toBe(false)
      expect(document.activeElement).toBe(card())
      expect(onOpenChange).toHaveBeenCalled()
    })

    it('hides Back when every earlier element has gone', async () => {
      await own(mountTour, { steps, open: true })
      await click('next')
      page.querySelector('#search')!.remove()
      await click('previous')
      expect(text('title')).toBe('Filters')
      expect(text('progress')).toBe('Step 1 of 2')
      expect(button('previous').hidden).toBe(true)
      expect(document.activeElement).toBe(button('next'))
    })

    it('returns focus to the menu button when the tour started from a menu that has closed', async () => {
      page.insertAdjacentHTML('beforeend', '<button id="help" popovertarget="menu">Help</button><div id="menu" popover style="display:block"><button id="item">Tour</button></div>')
      page.querySelector<HTMLElement>('#item')!.focus()
      await own(mountTour, { steps, open: true })
      page.querySelector<HTMLElement>('#menu')!.style.display = ''
      await click('skip')
      expect(document.activeElement).toBe(page.querySelector('#help'))
    })

    it('can be skipped, and closes with Escape from the page unless something there is open', async () => {
      const onEnd = vi.fn()
      const tour = await own(mountTour, { steps, open: true, onEnd })
      await click('skip')
      expect(document.activeElement).toBe(opener)
      await tour.set({ open: true })
      const dialog = document.createElement('dialog')
      dialog.open = true
      const field = document.createElement('input')
      dialog.append(field)
      page.append(dialog)
      expect((await escape(field)).defaultPrevented).toBe(false)
      expect(root().hidden).toBe(false)
      const search = page.querySelector<HTMLElement>('#search')!
      search.focus()
      expect((await escape(search)).defaultPrevented).toBe(true)
      expect(root().hidden).toBe(true)
      // The user had already gone on with the page.
      expect(document.activeElement).toBe(search)
      expect(onEnd.mock.calls.map(([details]) => details.reason)).toEqual(['skipped', 'escape'])
    })

    it('stays open when the owner refuses, uses translated texts and cleans up on unmount', async () => {
      const onOpenChange = vi.fn(() => false)
      const onEnd = vi.fn()
      const props: ProductTourOptions = {
        steps, open: true, onOpenChange, onEnd, previousLabel: 'Назад', nextLabel: 'Далі', skipLabel: 'Пропустити',
        formatProgress: (current, total) => `Крок ${current} з ${total}`,
      }
      const tour = await mountTour(host, props)
      app = tour
      await settle()
      expect([text('progress'), button('skip').textContent!.trim(), button('previous').textContent!.trim(), button('next').textContent!.trim()])
        .toEqual(['Крок 1 з 3', 'Пропустити', 'Назад', 'Далі'])
      await escape()
      expect(onOpenChange.mock.calls).toEqual([[false]])
      expect(root().hidden).toBe(false)
      // The application closes it later for its own reason, not because of the refused Escape.
      await tour.update({ ...props, nextLabel: 'Наступний' })
      await settle()
      await tour.update({ ...props, open: false })
      await settle()
      expect(onEnd.mock.calls).toEqual([[{ reason: 'programmatic', version: undefined, index: 0 }]])
      await tour.update(props)
      await settle()
      await app.destroy()
      app = undefined
      expect(document.activeElement).toBe(opener)
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      document.body.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
    })

    it('shows a hint without moving focus or scrolling and reports its version', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      try {
        const onEnd = vi.fn()
        const hint = await own(mountHint, { target: '#filters', title: 'New', content: 'Filter by teacher.', version: 'filters-1', onEnd })
        expect(root().hidden).toBe(true)
        await hint.set({ open: true })
        expect(root().hidden).toBe(false)
        expect(document.activeElement).toBe(opener)
        expect(scrollIntoView).not.toHaveBeenCalled()
        vi.runAllTimers()
        expect(document.querySelector('[data-um-announcer]')!.textContent).toBe('New. Filter by teacher.')
        await click('next')
        expect(root().hidden).toBe(true)
        expect(document.querySelector('[data-um-announcer]')).toBeNull()
        expect(document.activeElement).toBe(opener)
        expect(onEnd.mock.calls).toEqual([[{ reason: 'completed', version: 'filters-1', index: 0 }]])
        await hint.set({ open: true })
        await escape()
        expect(onEnd.mock.lastCall![0].reason).toBe('escape')
      } finally {
        vi.useRealTimers()
      }
    })
  })
}
