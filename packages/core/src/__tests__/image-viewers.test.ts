import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stubModalDialog } from '../../test-support/media-stubs.js'
import { ImageCompareController } from '../image-compare.js'
import type { ImageCompareOptions } from '../image-compare.js'
import { ImageGalleryController } from '../image-gallery.js'
import type { ImageGalleryOptions } from '../image-gallery.js'
import { QrCodeController } from '../qr-code.js'
import type { QrCodeOptions } from '../qr-code.js'

const cleanups: (() => void)[] = []
beforeEach(() => { cleanups.push(stubModalDialog()) })
afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function setup<Options extends object>(
  Type: new (root: HTMLElement, readOptions: () => Options) => { connect: () => void; sync: () => void; disconnect: () => void },
  options: Options,
) {
  const root = document.createElement('section')
  document.body.append(root)
  let current = options
  const controller = new Type(root, () => current)
  cleanups.push(() => controller.disconnect())
  controller.connect()
  return {
    root,
    controller,
    find: <E extends Element = HTMLElement>(selector: string) => root.querySelector<E>(selector)!,
    update(next: Partial<Options>) { current = { ...current, ...next }; controller.sync() },
  }
}
const press = (target: Element, key: string, init: KeyboardEventInit = {}) => {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
}
const point = (target: EventTarget, type: string, x: number, y: number, init: PointerEventInit = {}) => {
  target.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, bubbles: true, cancelable: true, ...init }))
}

describe('image gallery', () => {
  const items = ['Hall', 'Library', 'Park'].map((alt, index) => ({ src: `/t${index}.svg`, fullSrc: `/f${index}.svg`, alt }))
  const gallery = (options: Partial<ImageGalleryOptions> = {}) => {
    const view = setup<ImageGalleryOptions>(ImageGalleryController, { items, label: 'Campus', ...options })
    return {
      ...view,
      dialog: view.find<HTMLDialogElement>('dialog'),
      stage: view.find('.image-gallery-stage'),
      thumbs: () => [...view.root.querySelectorAll<HTMLButtonElement>('.image-gallery-thumb')],
      counter: () => view.find('.image-gallery-counter').textContent,
      status: () => view.find('.image-gallery-status').textContent,
    }
  }

  it('names a thumbnail with its visible caption, so that voice control finds it', () => {
    const { thumbs } = gallery({ items: [
      { src: '/a.svg', alt: 'Hall with blue windows', caption: 'Main building' },
      { src: '/b.svg', alt: 'Library', caption: 'Library' },
    ] })
    expect(thumbs().map(thumb => thumb.getAttribute('aria-label'))).toEqual([
      'Open Main building. Hall with blue windows (1 of 2)', 'Open Library (2 of 2)',
    ])
  })

  it('returns focus to the thumbnail even when the click did not focus it, as in Safari', () => {
    const { dialog, find, thumbs } = gallery()
    thumbs()[1]!.click()
    expect(dialog.open).toBe(true)
    expect(document.activeElement).toBe(find('.image-gallery-close'))
    find('.image-gallery-close').click()
    expect(document.activeElement).toBe(thumbs()[1])
  })

  it('describes the dialog by the current image and announces each new one', () => {
    const { dialog, find, status, thumbs } = gallery()
    thumbs()[0]!.click()
    expect(document.getElementById(dialog.getAttribute('aria-describedby')!)).toBe(find('.image-gallery-status'))
    expect(status()).toBe('Image 1 of 3: Hall')
    press(dialog, 'ArrowRight')
    expect(status()).toBe('Image 2 of 3: Library')
  })

  it('translates the thumbnails in place, without losing focus', () => {
    const { thumbs, update } = gallery()
    const before = thumbs()
    before[1]!.focus()
    update({ labels: { openImage: (index, total, alt) => `Відкрити ${alt}, ${index} з ${total}` } })
    expect(thumbs()).toEqual(before)
    expect(before[1]!.getAttribute('aria-label')).toBe('Відкрити Library, 2 з 3')
    expect(document.activeElement).toBe(before[1])
  })

  it('changes the image on a sideways swipe only', () => {
    const { counter, stage } = gallery({ defaultOpen: true })
    const swipe = (x: number, y: number, end: EventTarget = stage) => {
      point(stage, 'pointerdown', 200, 200)
      point(end, 'pointerup', 200 + x, 200 + y)
    }
    swipe(-120, 10)
    expect(counter()).toBe('2 / 3')
    // The finger often leaves the stage before it is lifted.
    swipe(120, 0, document)
    expect(counter()).toBe('1 / 3')
    swipe(-60, 150)
    expect(counter()).toBe('1 / 3')
    // The browser took the gesture for scrolling.
    point(stage, 'pointerdown', 200, 200)
    point(stage, 'pointercancel', 100, 200)
    point(stage, 'pointerup', 50, 200)
    expect(counter()).toBe('1 / 3')
  })

  it('mirrors arrows and swipes right to left', () => {
    const { counter, dialog, root, stage } = gallery({ defaultOpen: true })
    root.dir = 'rtl'
    press(dialog, 'ArrowLeft')
    expect(counter()).toBe('2 / 3')
    point(stage, 'pointerdown', 100, 0)
    point(stage, 'pointerup', 220, 0)
    expect(counter()).toBe('3 / 3')
  })

  it('moves around an enlarged image with the arrows instead of leaving it', () => {
    const { counter, dialog, find, stage } = gallery({ defaultOpen: true })
    press(dialog, '+')
    expect(stage.dataset.zoomed).toBe('true')
    press(dialog, 'ArrowRight')
    press(dialog, 'ArrowDown')
    const scroller = find('.image-gallery-media-wrap')
    expect(scroller.scrollLeft).toBeGreaterThan(0)
    expect(scroller.scrollTop).toBeGreaterThan(0)
    expect(counter()).toBe('1 / 3')
    // The next image starts at its normal size.
    find('.image-gallery-next').click()
    expect(counter()).toBe('2 / 3')
    expect(stage.hasAttribute('data-zoomed')).toBe(false)
  })

  it('reports a broken image aloud and recovers on the next one', () => {
    const { dialog, find, stage, status } = gallery({ defaultOpen: true })
    expect(stage.dataset.loading).toBe('true')
    find('.image-gallery-full').dispatchEvent(new Event('error'))
    expect(stage.hasAttribute('data-loading')).toBe(false)
    expect(find('.image-gallery-error').hidden).toBe(false)
    expect(status()).toBe('Image 1 of 3: Hall. This image could not be loaded. Check your connection and reload the page.')
    press(dialog, 'ArrowRight')
    expect(find('.image-gallery-error').hidden).toBe(true)
    expect(find('.image-gallery-full').hidden).toBe(false)
    find('.image-gallery-full').dispatchEvent(new Event('load'))
    expect(stage.hasAttribute('data-loading')).toBe(false)
  })

  it('keeps focus on a button that reached the end of the row', () => {
    const { counter, find } = gallery({ defaultOpen: true, defaultIndex: 1, loop: false })
    const next = find<HTMLButtonElement>('.image-gallery-next')
    next.focus()
    next.click()
    next.click()
    expect(counter()).toBe('3 / 3')
    expect(next.getAttribute('aria-disabled')).toBe('true')
    expect(next.disabled).toBe(false)
    expect(document.activeElement).toBe(next)
  })

  it('shows and announces a controlled image only when the owner accepts it', () => {
    const onIndexChange = vi.fn()
    const { counter, dialog, status, update } = gallery({ open: true, index: 0, onIndexChange })
    press(dialog, 'ArrowRight')
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(1)
    expect(counter()).toBe('1 / 3')
    expect(status()).toBe('Image 1 of 3: Hall')
    update({ index: 1 })
    expect(status()).toBe('Image 2 of 3: Library')
  })

  it('closes with the page element and ignores later gestures', () => {
    const { controller, counter, dialog, stage } = gallery({ defaultOpen: true })
    point(stage, 'pointerdown', 200, 0)
    controller.disconnect()
    expect(dialog.open).toBe(false)
    point(document, 'pointerup', 0, 0)
    expect(counter()).toBe('1 / 3')
  })
})

describe('image comparison', () => {
  const compare = (options: Partial<ImageCompareOptions> = {}) => {
    const onPositionChange = vi.fn()
    const view = setup<ImageCompareOptions>(ImageCompareController, {
      beforeSrc: '/a.svg', beforeAlt: 'Old', afterSrc: '/b.svg', afterAlt: 'New', onPositionChange, ...options,
    })
    const stage = view.find('.image-compare-stage')
    stage.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100)
    // jsdom knows one mouse only.
    stage.setPointerCapture = vi.fn()
    return { ...view, stage, range: view.find<HTMLInputElement>('input'), onPositionChange }
  }
  const touch = { pointerType: 'touch', pointerId: 7 }

  it('lets the page scroll under a finger and follows only a move along the slider', () => {
    const { onPositionChange, range, stage } = compare()
    point(stage, 'pointerdown', 20, 50, touch)
    point(stage, 'pointermove', 22, 90, touch)
    point(stage, 'pointercancel', 22, 90, touch)
    expect(onPositionChange).not.toHaveBeenCalled()

    point(stage, 'pointerdown', 20, 50, touch)
    point(stage, 'pointermove', 60, 52, touch)
    expect(range.value).toBe('30')
    expect(stage.setPointerCapture).toHaveBeenCalledExactlyOnceWith(7)
    point(stage, 'pointerup', 60, 52, touch)
    point(stage, 'pointermove', 160, 52, touch)
    expect(range.value).toBe('30')
  })

  it('moves to a tap and ignores a second finger', () => {
    const { range, stage } = compare()
    point(stage, 'pointerdown', 150, 50, touch)
    point(stage, 'pointerdown', 10, 50, { ...touch, pointerId: 8 })
    point(stage, 'pointerup', 10, 50, { ...touch, pointerId: 8 })
    expect(range.value).toBe('50')
    point(stage, 'pointerup', 151, 50, touch)
    expect(range.value).toBe('76')
  })

  it('follows a mouse at once and hands the keyboard over to the slider', () => {
    const { range, root, stage } = compare()
    point(stage, 'pointerdown', 50, 50, { pointerType: 'mouse' })
    expect(range.value).toBe('25')
    expect(document.activeElement).toBe(range)
    expect(root.dataset.dragging).toBe('true')
    point(stage, 'pointermove', 100, 50, { pointerType: 'mouse' })
    expect(stage.style.getPropertyValue('--image-compare-position')).toBe('50%')
    point(stage, 'pointerup', 100, 50, { pointerType: 'mouse' })
    expect(root.hasAttribute('data-dragging')).toBe(false)
  })

  it('moves the divider the way the arrow points', () => {
    const { range, root, update } = compare()
    press(range, 'ArrowRight')
    expect(range.value).toBe('51')
    root.dir = 'rtl'
    press(range, 'ArrowRight')
    expect(range.value).toBe('50')
    root.dir = 'ltr'
    update({ orientation: 'vertical' })
    press(range, 'ArrowDown')
    expect(range.value).toBe('51')
    press(range, 'ArrowDown', { shiftKey: true })
    expect(range.value).toBe('61')
    press(range, 'ArrowUp', { shiftKey: true })
    expect(range.value).toBe('51')
  })

  it('goes back to the start on a form reset, unless the page cancels it', () => {
    vi.useFakeTimers()
    const { onPositionChange, range, root, update } = compare({ defaultPosition: 40 })
    const form = document.createElement('form')
    document.body.append(form)
    form.append(root)
    update({})
    press(range, 'End')
    let cancel = true
    form.addEventListener('reset', event => { if (cancel) event.preventDefault() })
    form.reset()
    vi.runAllTimers()
    expect(range.value).toBe('100')
    cancel = false
    form.reset()
    vi.runAllTimers()
    expect(range.value).toBe('40')
    expect(onPositionChange).toHaveBeenLastCalledWith(40)
  })

  it('stays quiet after disconnect', () => {
    const { controller, onPositionChange, range, stage } = compare()
    point(stage, 'pointerdown', 50, 50, { pointerType: 'mouse' })
    onPositionChange.mockClear()
    controller.disconnect()
    point(stage, 'pointermove', 100, 50, { pointerType: 'mouse' })
    press(range, 'End')
    expect(onPositionChange).not.toHaveBeenCalled()
  })
})

describe('QR code', () => {
  const qr = (options: Partial<QrCodeOptions> = {}) => setup<QrCodeOptions>(QrCodeController, { value: 'https://umstack.dev', ...options })

  it('says what the code holds, but not all of a long text', () => {
    const { find, update } = qr()
    expect(find('svg').getAttribute('aria-label')).toBe('QR code for https://umstack.dev')
    update({ value: 'ї'.repeat(500) })
    expect(find('svg').getAttribute('aria-label')).toBe(`QR code for ${'ї'.repeat(200)}…`)
  })

  it('goes back to a picture after a message', () => {
    const { find, root, update } = qr({ value: '' })
    expect(find('.qr-code-message')).not.toBeNull()
    update({ value: 'A' })
    expect(root.dataset.status).toBe('ready')
    expect(find('.qr-code-message')).toBeNull()
    expect(find('.qr-code-modules').getAttribute('d')).toMatch(/^M4 4h7/)
  })

  it('keeps the downloaded file readable until the browser has taken it', () => {
    vi.useFakeTimers()
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:qr')
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.href).toBe('blob:qr')
      expect(this.download).toBe('course.svg')
    })
    const { find } = qr({ showDownload: true, downloadName: 'course.svg' })
    find('.qr-code-download').click()
    expect(create).toHaveBeenCalledTimes(1)
    expect(click).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1000)
    expect(revoke).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:qr')
    expect(document.querySelector('a')).toBeNull()
  })
})
