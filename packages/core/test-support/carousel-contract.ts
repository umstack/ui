import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CarouselOptions } from '../src/carousel.js'
import { stubCarouselLayout } from '../src/__tests__/carousel-layout.js'

export interface CarouselTestSlide {
  id: string
  label?: string
  thumbnail?: string
}
export interface CarouselTestProps extends CarouselOptions {
  slides: CarouselTestSlide[]
}
export interface CarouselTestView {
  container: HTMLElement
  update: (props: Partial<CarouselTestProps>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const slides = (...ids: string[]): CarouselTestSlide[] => ids.map(id => ({ id }))

/**
 * Run the same user-visible contract against each adapter's actual renderer.
 * Render one Carousel labelled by props.label, and one keyed CarouselSlide per entry
 * holding `<button type="button">Open {id}</button>`.
 */
export function carouselContract(adapter: string, mount: (props: CarouselTestProps) => Promise<CarouselTestView>) {
  describe(`${adapter} Carousel runtime`, () => {
    let view: CarouselTestView
    let restoreLayout: () => void
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      restoreLayout = stubCarouselLayout()
    })
    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
      restoreLayout()
      vi.useRealTimers()
    })
    const setup = async (props: Partial<CarouselTestProps> = {}) => {
      view = await mount({ label: 'Campus news', slides: slides('a', 'b', 'c'), ...props })
      await view.flush()
    }
    const all = (selector: string) => [...view.container.querySelectorAll<HTMLElement>(selector)]
    const get = (name: string) => view.container.querySelector<HTMLElement>(`.carousel-${name}`)!
    const names = (selector: string) => all(selector).map(node => node.getAttribute('aria-label'))
    const current = () => all('.carousel-indicator').findIndex(node => node.getAttribute('aria-current') === 'true')
    const click = async (node: HTMLElement) => { node.focus(); node.click(); await view.flush() }
    const swipe = async (left: number) => {
      get('viewport').dispatchEvent(new Event('pointerdown', { bubbles: true }))
      get('viewport').scrollLeft = left
      get('viewport').dispatchEvent(new Event('scrollend'))
      await view.flush()
    }

    it('exposes a named carousel region with named slides, buttons, and indicators', async () => {
      await setup({ slides: [{ id: 'a', label: 'Open day' }, { id: 'b' }, { id: 'c' }] })
      const root = view.container.querySelector<HTMLElement>('section.carousel')!
      expect(root.getAttribute('aria-label')).toBe('Campus news')
      expect(root.getAttribute('aria-roledescription')).toBe('carousel')
      expect(all('.carousel-viewport > .carousel-slide').map(slide => [slide.getAttribute('role'), slide.getAttribute('aria-roledescription')]))
        .toEqual(Array(3).fill(['group', 'slide']))
      expect(names('.carousel-slide')).toEqual(['Open day', '2 of 3', '3 of 3'])
      expect(names('.carousel-indicator')).toEqual(['Open day', '2 of 3', '3 of 3'])
      expect(get('indicators').getAttribute('aria-label')).toBe('Choose slide to display')
      expect(all('.carousel > button').map(button => [button.getAttribute('aria-label'), button.getAttribute('type'), button.hidden]))
        .toEqual([['Previous slide', 'button', false], ['Next slide', 'button', false]])
      expect(get('viewport').tabIndex).toBe(0)
      expect(get('rotation')).toBeNull()
      expect(get('status').textContent).toBe('')
    })

    it('moves an uncontrolled carousel, announces the slide, and calls the current callback', async () => {
      const first = vi.fn(), second = vi.fn()
      await setup({ defaultIndex: 1, onIndexChange: first })
      expect(current()).toBe(1)
      expect(get('viewport').scrollLeft).toBe(100)
      await click(get('next'))
      expect(first).toHaveBeenCalledExactlyOnceWith(2)
      expect(get('viewport').scrollLeft).toBe(200)
      expect(get('status').textContent).toBe('3 of 3')
      expect(get('next').getAttribute('aria-disabled')).toBe('true')
      expect(document.activeElement).toBe(get('next'))
      await click(get('next'))
      expect(first).toHaveBeenCalledOnce()
      await view.update({ defaultIndex: 0, onIndexChange: second })
      expect(current()).toBe(2)
      await click(all('.carousel-indicator')[0]!)
      expect(second).toHaveBeenCalledExactlyOnceWith(0)
      expect(first).toHaveBeenCalledOnce()
      expect(get('viewport').scrollLeft).toBe(0)
      expect(get('previous').getAttribute('aria-disabled')).toBe('true')
    })

    it('waits for a controlled owner and returns a rejected swipe', async () => {
      const change = vi.fn()
      await setup({ index: 0, onIndexChange: change })
      await click(get('next'))
      expect(change).toHaveBeenCalledExactlyOnceWith(1)
      expect(current()).toBe(0)
      expect(get('viewport').scrollLeft).toBe(0)
      await view.update({ index: 1 })
      expect(current()).toBe(1)
      expect(get('viewport').scrollLeft).toBe(100)
      get('next').blur()
      await swipe(200)
      expect(change).toHaveBeenLastCalledWith(2)
      expect(change).toHaveBeenCalledTimes(2)
      vi.advanceTimersByTime(250)
      expect(get('viewport').scrollLeft).toBe(100)
      expect(current()).toBe(1)
    })

    it('adopts the slide where native scrolling settles', async () => {
      const change = vi.fn()
      await setup({ onIndexChange: change })
      await swipe(196)
      expect(change).toHaveBeenCalledExactlyOnceWith(2)
      expect(current()).toBe(2)
      // The browser owns the final snap position; do not fight it.
      vi.advanceTimersByTime(1000)
      expect(get('viewport').scrollLeft).toBe(196)
    })

    it('pages through several slides per view and ends on the last full view', async () => {
      const change = vi.fn()
      await setup({ slides: slides('a', 'b', 'c', 'd', 'e'), slidesPerView: 2, onIndexChange: change })
      expect(names('.carousel-indicator')).toEqual(['1 to 2 of 5', '3 to 4 of 5', '4 to 5 of 5'])
      expect(all('.carousel-slide').map(slide => slide.dataset.snap)).toEqual(['', 'none', '', '', 'none'])
      await click(get('next'))
      await click(get('next'))
      expect(change.mock.calls).toEqual([[2], [3]])
      expect(get('viewport').scrollLeft).toBe(300)
      await view.update({ slidesPerMove: 1 })
      expect(all('.carousel-indicator')).toHaveLength(4)
      expect(current()).toBe(3)
      await view.update({ slidesPerView: 5 })
      expect(get('next').hidden).toBe(true)
    })

    it('scrolls with arrow, Home, and End keys only while the viewport has focus', async () => {
      const change = vi.fn()
      await setup({ onIndexChange: change })
      const press = async (key: string, target: Element = get('viewport')) => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
        target.dispatchEvent(event)
        await view.flush()
        return event.defaultPrevented
      }
      expect(await press('ArrowRight')).toBe(true)
      await press('End')
      await press('ArrowLeft')
      await press('Home')
      expect(change.mock.calls).toEqual([[1], [2], [1], [0]])
      expect(await press('ArrowRight', view.container.querySelector('.carousel-slide button')!)).toBe(false)
      expect(await press('ArrowDown')).toBe(false)
      expect(change).toHaveBeenCalledTimes(4)
    })

    it('brings an off-screen slide into view when keyboard focus enters it', async () => {
      await setup()
      const buttons = all('.carousel-slide button')
      expect(all('[inert], [aria-hidden="true"]:not(svg)')).toEqual([])
      buttons[2]!.focus()
      await view.flush()
      expect(document.activeElement).toBe(buttons[2])
      expect(current()).toBe(2)
      expect(get('viewport').scrollLeft).toBe(200)
    })

    it('handles zero slides, one slide, and slides added or removed', async () => {
      const change = vi.fn()
      await setup({ slides: [], onIndexChange: change })
      const chrome = () => [get('previous').hidden, get('next').hidden, get('indicators').hidden, get('viewport').hasAttribute('tabindex')]
      expect(chrome()).toEqual([true, true, true, false])
      await view.update({ slides: slides('a') })
      expect(chrome()).toEqual([true, true, true, false])
      expect(names('.carousel-slide')).toEqual(['1 of 1'])
      await view.update({ slides: slides('a', 'b', 'c') })
      expect(chrome()).toEqual([false, false, false, true])
      await click(get('next'))
      await click(get('next'))
      await view.update({ slides: slides('a', 'b') })
      expect(current()).toBe(1)
      expect(get('viewport').scrollLeft).toBe(100)
      // The visible slide stays put when another one is added before it.
      await view.update({ slides: slides('new', 'a', 'b') })
      expect(current()).toBe(2)
      expect(change.mock.calls).toEqual([[1], [2]])
      get('previous').focus()
      await view.update({ slides: slides('b') })
      expect(chrome().slice(0, 3)).toEqual([true, true, true])
      expect(document.activeElement).toBe(get('viewport'))
    })

    it('rotates only when asked and offers a button that stops it', async () => {
      const change = vi.fn()
      await setup({ autoplay: true, autoplayInterval: 1000, onIndexChange: change })
      const button = get('rotation')
      expect(view.container.querySelector('button')).toBe(button)
      expect(button.getAttribute('aria-label')).toBe('Stop slide rotation')
      vi.advanceTimersByTime(1000)
      await view.flush()
      vi.advanceTimersByTime(2000)
      await view.flush()
      expect(change.mock.calls).toEqual([[1], [2], [0]])
      expect(get('status').textContent).toBe('')
      await click(button)
      expect(button.getAttribute('aria-label')).toBe('Start slide rotation')
      vi.advanceTimersByTime(5000)
      expect(change).toHaveBeenCalledTimes(3)
      await click(button)
      vi.advanceTimersByTime(1000)
      await view.flush()
      expect(change).toHaveBeenLastCalledWith(1)
      await view.update({ autoplay: false })
      expect(get('rotation')).toBeNull()
      vi.advanceTimersByTime(5000)
      expect(change).toHaveBeenCalledTimes(4)
    })

    it('shows and hides chrome, wraps when looping, and localizes every name', async () => {
      await setup({ hideControls: true, hideIndicators: true, disableAnimation: true })
      expect(all('.carousel button').filter(button => !button.closest('.carousel-slide'))).toEqual([])
      expect(view.container.querySelector('.carousel')!.hasAttribute('data-disable-animation')).toBe(true)
      await view.update({
        hideControls: false, hideIndicators: false, loop: true,
        labels: { carousel: 'карусель', slide: 'слайд', previous: 'Назад', position: (first, _last, count) => `${first} з ${count}` },
      })
      expect(view.container.querySelector('.carousel')!.getAttribute('aria-roledescription')).toBe('карусель')
      expect(names('.carousel-slide')).toEqual(['1 з 3', '2 з 3', '3 з 3'])
      expect(get('previous').getAttribute('aria-label')).toBe('Назад')
      expect(get('previous').hidden).toBe(false)
      expect(get('next').getAttribute('aria-label')).toBe('Next slide')
      expect(get('previous').hasAttribute('aria-disabled')).toBe(false)
      await click(get('previous'))
      expect(current()).toBe(2)
    })

    it('loops endlessly without copying slides', async () => {
      const change = vi.fn()
      await setup({ loop: true, onIndexChange: change })
      const buttons = all('.carousel-slide button')
      const first = () => all('.carousel-slide').findIndex(slide => slide.offsetLeft === get('viewport').scrollLeft)
      for (const expected of [1, 2, 0]) {
        const before = get('viewport').scrollLeft
        await click(get('next'))
        expect(first()).toBe(expected)
        expect(get('viewport').scrollLeft).toBeGreaterThanOrEqual(before)
        get('viewport').dispatchEvent(new Event('scrollend'))
      }
      await swipe(0)
      expect(change.mock.calls).toEqual([[1], [2], [0], [2]])
      expect(all('.carousel-slide button')).toEqual(buttons)
      await view.update({ loop: false })
      expect(all('.carousel-slide').map(slide => slide.style.order)).toEqual(['', '', ''])
      expect(get('viewport').scrollLeft).toBe(200)
    })

    it('scrolls vertically when asked', async () => {
      await setup({ orientation: 'vertical' })
      expect(view.container.querySelector<HTMLElement>('.carousel')!.dataset.orientation).toBe('vertical')
      const press = (key: string) => get('viewport').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      press('ArrowRight')
      press('ArrowDown')
      await view.flush()
      expect(current()).toBe(1)
      expect([get('viewport').scrollTop, get('viewport').scrollLeft]).toEqual([100, 0])
      await view.update({ orientation: 'horizontal' })
      expect(get('viewport').scrollLeft).toBe(100)
    })

    it('shows thumbnails in the indicators', async () => {
      await setup({ slides: [{ id: 'a', label: 'Open day', thumbnail: '/a.jpg' }, { id: 'b', thumbnail: '/b.jpg' }, { id: 'c' }] })
      const images = () => all('.carousel-indicator').map(button => button.querySelector('img')?.getAttribute('src'))
      expect(images()).toEqual(['/a.jpg', '/b.jpg', undefined])
      expect(all('.carousel-indicator img').map(image => image.getAttribute('alt'))).toEqual(['', ''])
      expect(names('.carousel-indicator')).toEqual(['Open day', '2 of 3', '3 of 3'])
      await click(all('.carousel-indicator')[1]!)
      expect(current()).toBe(1)
      await view.update({ slides: slides('b', 'c') })
      expect(view.container.querySelector('.carousel')!.hasAttribute('data-thumbnails')).toBe(adapter === 'Web')
    })

    it('drags with a mouse only when asked', async () => {
      const change = vi.fn()
      await setup({ onIndexChange: change })
      const drag = async () => {
        const fire = (target: EventTarget, type: string, clientX: number, buttons: number) => target.dispatchEvent(
          Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, clientX, buttons }), { pointerType: 'mouse', pointerId: 1 }))
        fire(get('viewport'), 'pointerdown', 90, 1)
        fire(window, 'pointermove', 40, 1)
        fire(window, 'pointerup', 40, 0)
        get('viewport').dispatchEvent(new Event('scrollend'))
        await view.flush()
      }
      await drag()
      expect(change).not.toHaveBeenCalled()
      await view.update({ mouseDrag: true })
      await drag()
      expect(change).toHaveBeenCalledExactlyOnceWith(1)
      expect(get('viewport').scrollLeft).toBe(100)
    })

    it('stops timers and listeners after it is removed', async () => {
      const change = vi.fn()
      await setup({ autoplay: true, autoplayInterval: 1000, onIndexChange: change })
      const next = get('next')
      await view.destroy()
      view = undefined as unknown as CarouselTestView
      vi.advanceTimersByTime(5000)
      next.click()
      expect(change).not.toHaveBeenCalled()
      expect(vi.getTimerCount()).toBe(0)
    })
  })
}
