import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ImageCompareOptions } from '../src/image-compare.js'

export interface ImageCompareTestView {
  container: HTMLElement
  update: (props: Partial<ImageCompareOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export function imageCompareContract(adapter: string, mount: (props: ImageCompareOptions) => Promise<ImageCompareTestView>) {
  describe(`${adapter} ImageCompare runtime`, () => {
    let view: ImageCompareTestView | undefined
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<ImageCompareOptions> = {}) => {
      view = await mount({
        beforeSrc: '/before.svg',
        beforeAlt: 'Room before renovation',
        afterSrc: '/after.svg',
        afterAlt: 'Room after renovation',
        label: 'Renovation comparison',
        ...props,
      })
      await view.flush()
    }

    it('renders native range slider, badges, and updates position on input and keyboard shortcuts', async () => {
      const onPositionChange = vi.fn()
      await setup({ defaultPosition: 40, onPositionChange, beforeLabel: 'До', afterLabel: 'Після' })
      const root = view!.container.querySelector<HTMLElement>('.image-compare')!
      const range = root.querySelector<HTMLInputElement>('input.image-compare-range')!
      expect(range.type).toBe('range')
      expect(range.value).toBe('40')
      expect(root.dataset.position).toBe('40')
      expect(range.getAttribute('aria-valuetext')).toBe('40% До, 60% Після')

      range.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', bubbles: true }))
      range.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }))
      await view!.flush()
      expect(range.value).toBe('50')
      expect(onPositionChange).toHaveBeenLastCalledWith(50)

      range.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
      await view!.flush()
      expect(range.value).toBe('100')

      range.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
      await view!.flush()
      expect(range.value).toBe('0')
    })

    it('supports controlled mode, disabled/readonly guards, and rejects unsafe URLs', async () => {
      const onPositionChange = vi.fn()
      await setup({ position: 60, onPositionChange })
      const range = view!.container.querySelector<HTMLInputElement>('input.image-compare-range')!
      range.value = '80'
      range.dispatchEvent(new Event('input', { bubbles: true }))
      await view!.flush()
      expect(onPositionChange).toHaveBeenCalledWith(80)
      expect(range.value).toBe('60')

      await view!.update({ position: 80, readOnly: true })
      expect(range.value).toBe('80')
      onPositionChange.mockClear()
      range.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
      await view!.flush()
      expect(onPositionChange).not.toHaveBeenCalled()

      await view!.update({ beforeSrc: 'javascript:alert(1)' })
      expect(view!.container.querySelector<HTMLImageElement>('.image-compare-before')!.getAttribute('src')).toBeNull()
    })

    it('participates in native form submission and reset', async () => {
      const form = document.createElement('form')
      document.body.append(form)
      await setup({ name: 'split', defaultPosition: 35 })
      form.append(view!.container)
      await view!.update({ name: 'split', defaultPosition: 35 })

      const range = form.querySelector<HTMLInputElement>('input.image-compare-range')!
      range.value = '75'
      range.dispatchEvent(new Event('input', { bubbles: true }))
      await view!.flush()
      expect(new FormData(form).get('split')).toBe('75')

      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      try {
        form.reset()
        vi.runAllTimers()
      } finally {
        vi.useRealTimers()
      }
      await view!.flush()
      expect(range.value).toBe('35')
      expect(form.querySelector<HTMLElement>('.image-compare-stage')!.style.getPropertyValue('--image-compare-position')).toBe('35%')
    })

    it('updates images, names, and direction in place and stays quiet after it unmounts', async () => {
      const onPositionChange = vi.fn()
      await setup({ onPositionChange })
      const root = view!.container.querySelector<HTMLElement>('.image-compare')!
      const range = root.querySelector<HTMLInputElement>('input.image-compare-range')!
      expect(root.getAttribute('aria-label')).toBe('Renovation comparison')
      await view!.update({ beforeSrc: '/old.svg', beforeAlt: 'Стара аудиторія', beforeLabel: 'Було', label: 'Ремонт', orientation: 'vertical', disabled: true })
      expect(root.getAttribute('aria-label')).toBe('Ремонт')
      expect(root.dataset.orientation).toBe('vertical')
      expect(root.dataset.disabled).toBe('true')
      expect(root.querySelector('.image-compare-before')!.getAttribute('src')).toBe('/old.svg')
      expect(root.querySelector('.image-compare-badge-before')!.textContent).toBe('Було')
      expect(root.querySelectorAll('input.image-compare-range')).toHaveLength(1)
      expect(range.disabled).toBe(true)
      expect(range.getAttribute('aria-valuetext')).toBe('50% Було, 50% After')

      await view!.destroy()
      view = undefined
      range.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
      expect(onPositionChange).not.toHaveBeenCalled()
    })
  })
}
