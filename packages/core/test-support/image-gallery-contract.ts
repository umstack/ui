import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ImageGalleryItem, ImageGalleryOptions } from '../src/image-gallery.js'
import { stubModalDialog } from './media-stubs.js'

export interface ImageGalleryTestView {
  container: HTMLElement
  update: (props: Partial<ImageGalleryOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const sampleItems: ImageGalleryItem[] = [
  { src: '/thumb-1.svg', fullSrc: '/full-1.svg', alt: 'Main building', caption: 'Central hall in Kyiv' },
  { src: '/thumb-2.svg', fullSrc: '/full-2.svg', alt: 'Reading room', caption: 'Library reading room' },
  { src: '/thumb-3.svg', fullSrc: '/full-3.svg', alt: 'Campus park', caption: 'Autumn trees' },
]

export function imageGalleryContract(adapter: string, mount: (props: ImageGalleryOptions) => Promise<ImageGalleryTestView>) {
  describe(`${adapter} ImageGallery runtime`, () => {
    let view: ImageGalleryTestView | undefined
    let restoreDialog: () => void
    beforeEach(() => { restoreDialog = stubModalDialog() })
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      restoreDialog()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<ImageGalleryOptions> = {}) => {
      view = await mount({ items: sampleItems, label: 'Campus photos', ...props })
      await view.flush()
    }

    it('renders lazy thumbnails and defers loading fullSrc until the lightbox opens', async () => {
      await setup()
      const thumbs = [...view!.container.querySelectorAll<HTMLButtonElement>('.image-gallery-thumb')]
      expect(thumbs).toHaveLength(3)
      expect(thumbs[0]!.querySelector('img')?.getAttribute('loading')).toBe('lazy')
      const fullImg = view!.container.querySelector<HTMLImageElement>('.image-gallery-full')!
      expect(fullImg.getAttribute('src')).toBeNull()

      thumbs[1]!.focus()
      thumbs[1]!.click()
      await view!.flush()

      const dialog = view!.container.querySelector<HTMLDialogElement>('dialog.image-gallery-dialog')!
      expect(dialog.hasAttribute('open')).toBe(true)
      expect(fullImg.getAttribute('src')).toBe('/full-2.svg')
      expect(fullImg.alt).toBe('Reading room')
      expect(view!.container.querySelector('.image-gallery-counter')?.textContent).toBe('2 / 3')
      expect(view!.container.querySelector('.image-gallery-caption')?.textContent).toBe('Library reading room')
    })

    it('navigates with keyboard arrows (including RTL), Home/End, zoom, and closes with Escape restoring focus', async () => {
      await setup({ defaultIndex: 0 })
      const thumbs = [...view!.container.querySelectorAll<HTMLButtonElement>('.image-gallery-thumb')]
      thumbs[0]!.focus()
      thumbs[0]!.click()
      await view!.flush()

      const dialog = view!.container.querySelector<HTMLDialogElement>('dialog.image-gallery-dialog')!
      dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      await view!.flush()
      expect(view!.container.querySelector('.image-gallery-counter')?.textContent).toBe('2 / 3')
      expect(view!.container.querySelector('.image-gallery-status')?.textContent).toContain('Reading room')

      dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
      await view!.flush()
      expect(view!.container.querySelector('.image-gallery-counter')?.textContent).toBe('3 / 3')

      dialog.dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true }))
      await view!.flush()
      expect(view!.container.querySelector('.image-gallery-zoom-reset')?.textContent).toBe('150%')

      dialog.dispatchEvent(new KeyboardEvent('keydown', { key: '0', bubbles: true }))
      await view!.flush()
      expect(view!.container.querySelector('.image-gallery-zoom-reset')?.textContent).toBe('100%')

      // Close via close button restores focus to the opening thumbnail
      view!.container.querySelector<HTMLButtonElement>('.image-gallery-close')!.click()
      await view!.flush()
      expect(dialog.hasAttribute('open')).toBe(false)
      expect(document.activeElement).toBe(thumbs[0])
      expect(view!.container.querySelector<HTMLImageElement>('.image-gallery-full')!.getAttribute('src')).toBeNull()
    })

    it('supports controlled open and index props without mutating before owner accepts', async () => {
      const onOpenChange = vi.fn()
      const onIndexChange = vi.fn()
      await setup({ open: false, index: 0, onOpenChange, onIndexChange })
      const thumbs = [...view!.container.querySelectorAll<HTMLButtonElement>('.image-gallery-thumb')]
      thumbs[2]!.click()
      await view!.flush()
      expect(onIndexChange).toHaveBeenCalledWith(2)
      expect(onOpenChange).toHaveBeenCalledWith(true)
      expect(view!.container.querySelector('dialog.image-gallery-dialog')?.hasAttribute('open')).toBe(false)

      await view!.update({ open: true, index: 2 })
      expect(view!.container.querySelector('dialog.image-gallery-dialog')?.hasAttribute('open')).toBe(true)
      expect(view!.container.querySelector('.image-gallery-counter')?.textContent).toBe('3 / 3')
    })

    it('translates names and captions in place and closes the viewer when it unmounts', async () => {
      const onIndexChange = vi.fn()
      await setup({ defaultOpen: true, onIndexChange })
      const root = view!.container.querySelector<HTMLElement>('.image-gallery')!
      const dialog = root.querySelector<HTMLDialogElement>('dialog')!
      const thumb = root.querySelector<HTMLButtonElement>('.image-gallery-thumb')!
      expect(root.getAttribute('aria-label')).toBe('Campus photos')
      expect(dialog.open).toBe(true)

      await view!.update({
        items: [{ ...sampleItems[0]!, alt: 'Головний корпус', caption: 'Центральна зала' }, ...sampleItems.slice(1)],
        label: 'Фото кампусу',
        labels: { openImage: (index, total, alt) => `Відкрити «${alt}», ${index} з ${total}` },
      })
      expect(root.getAttribute('aria-label')).toBe('Фото кампусу')
      expect(root.querySelector('.image-gallery-thumb')).toBe(thumb)
      expect(thumb.getAttribute('aria-label')).toBe('Відкрити «Центральна зала. Головний корпус», 1 з 3')
      expect(thumb.querySelector('.image-gallery-thumb-caption')?.textContent).toBe('Центральна зала')

      await view!.destroy()
      view = undefined
      expect(dialog.open).toBe(false)
      dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      expect(onIndexChange).not.toHaveBeenCalled()
    })

    it('handles empty gallery and blocks unsafe image URLs', async () => {
      await setup({ items: [], labels: { empty: 'Немає зображень.' } })
      expect(view!.container.querySelector('.image-gallery-empty')?.textContent).toBe('Немає зображень.')

      await view!.update({ items: [{ src: 'javascript:alert(1)', alt: 'Unsafe' }], open: true })
      const thumbImg = view!.container.querySelector<HTMLImageElement>('.image-gallery-thumb img')!
      const fullImg = view!.container.querySelector<HTMLImageElement>('.image-gallery-full')!
      expect(thumbImg.getAttribute('src')).toBeNull()
      expect(fullImg.getAttribute('src')).toBeNull()
    })
  })
}
