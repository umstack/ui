import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultCropForImage, formatImageCropValue, parseImageCropValue } from '../src/image-cropper.js'
import type { ImageCropperOptions } from '../src/image-cropper.js'

export interface ImageCropperContractProps extends Omit<ImageCropperOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
}

export interface ImageCropperHarness {
  update(props: ImageCropperContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

const sampleImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2dIAAAAASUVORK5CYII='

export function imageCropperContract(
  adapter: string,
  mount: (host: HTMLElement, props: ImageCropperContractProps) => ImageCropperHarness | Promise<ImageCropperHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} ImageCropper`, () => {
    let host: HTMLElement
    let app: ImageCropperHarness | undefined
    const form = () => host.querySelector('form')!
    const part = <T extends Element = HTMLElement>(cls: string) => host.querySelector<T>(`.image-cropper-${cls}`)!
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`.image-cropper-button[data-action="${action}"]`)!
    const submitted = () => new FormData(form()).get('avatar')
    const parsed = () => parseImageCropValue(String(submitted() ?? ''))
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const start = async (props: ImageCropperContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('names the group, exposes controls, and submits crop JSON before notifying onValueChange', async () => {
      const seen: Array<[string, FormDataEntryValue | null]> = []
      await start({
        name: 'avatar',
        label: 'Profile photo',
        description: 'Crop and rotate before uploading',
        src: sampleImage,
        onValueChange: value => seen.push([value, submitted()]),
      })
      const group = host.querySelector('.image-cropper')!
      expect(group.getAttribute('role')).toBe('group')
      expect(document.getElementById(group.getAttribute('aria-labelledby')!)?.textContent?.trim()).toBe('Profile photo')
      expect(parsed()?.src).toBe(sampleImage)

      button('rotate-right').click()
      await settle()
      expect(parsed()?.rotation).toBe(90)
      expect(part('status').textContent).toBe('Rotated to 90°')
      expect(seen).toHaveLength(1)
      expect(seen[0]![1]).toBe(seen[0]![0])

      button('flip').click()
      await settle()
      expect(parsed()?.flipX).toBe(true)

      const zoom = part<HTMLInputElement>('zoom')
      zoom.value = '2'
      zoom.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(parsed()?.zoom).toBe(2)

      button('reset').click()
      await settle()
      expect([parsed()?.rotation, parsed()?.flipX, parsed()?.zoom]).toEqual([0, false, 1])
    })

    it('moves the crop frame with keyboard arrows respecting RTL and pointer drag', async () => {
      await start({ name: 'avatar', src: sampleImage })
      const frame = part<HTMLElement>('frame')
      const before = parsed()!.x
      frame.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      await settle()
      expect(parsed()!.x).toBeGreaterThan(before)

      // RTL flips horizontal arrow direction
      host.dir = 'rtl'
      const inRtl = parsed()!.x
      frame.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      await settle()
      expect(parsed()!.x).toBeLessThan(inRtl)
      host.dir = ''

      // Pointer drag moves crop frame
      const stage = part<HTMLElement>('stage')
      stage.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100)
      frame.setPointerCapture = () => {}
      const startY = parsed()!.y
      const down = new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 50, clientY: 20 })
      Object.defineProperty(down, 'pointerId', { value: 1 })
      frame.dispatchEvent(down)
      const move = new MouseEvent('pointermove', { bubbles: true, button: 0, clientX: 50, clientY: 40 })
      Object.defineProperty(move, 'pointerId', { value: 1 })
      frame.dispatchEvent(move)
      const up = new MouseEvent('pointerup', { bubbles: true, button: 0, clientX: 50, clientY: 40 })
      Object.defineProperty(up, 'pointerId', { value: 1 })
      frame.dispatchEvent(up)
      await settle()
      expect(parsed()!.y).toBeGreaterThan(startY)
    })

    it('validates required images, supports novalidate ARIA mode, and resets cleanly', async () => {
      const onValueChange = vi.fn()
      const initial = formatImageCropValue(defaultCropForImage(sampleImage))
      await start({ name: 'avatar', label: 'Avatar', required: true, onValueChange })
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part('error').textContent).toBe('Choose an image before submitting.')

      form().noValidate = true
      await settle()
      expect(part<HTMLInputElement>('file').required).toBe(false)
      expect(part<HTMLInputElement>('file').getAttribute('aria-required')).toBe('true')

      await app!.update({ name: 'avatar', defaultValue: initial, onValueChange })
      await settle()
      form().reset()
      await settle()
      expect(parsed()?.src).toBe(sampleImage)
      button('rotate-right').click()
      await settle()
      onValueChange.mockClear()

      // Cancelled reset keeps edited state
      const cancel = (e: Event) => e.preventDefault()
      form().addEventListener('reset', cancel)
      form().reset()
      await settle()
      expect(parsed()?.rotation).toBe(90)
      form().removeEventListener('reset', cancel)

      form().reset()
      await settle()
      expect(parsed()?.rotation).toBe(0)
      expect(onValueChange).not.toHaveBeenCalled()
    })

    it('excludes disabled from FormData, locks readOnly, and renders Ukrainian labels', async () => {
      const initial = formatImageCropValue(defaultCropForImage(sampleImage))
      await start({
        name: 'avatar',
        defaultValue: initial,
        disabled: true,
        labels: { rotateRight: 'Повернути праворуч', removeImage: 'Прибрати' },
      })
      expect(submitted()).toBeNull()
      expect(button('rotate-right').textContent?.trim()).toBe('Повернути праворуч')
      expect(button('remove').textContent?.trim()).toBe('Прибрати')

      await app!.update({ name: 'avatar', defaultValue: initial, readOnly: true })
      await settle()
      expect(parsed()?.src).toBe(sampleImage)
      button('rotate-right').click()
      await settle()
      expect(parsed()?.rotation).toBe(0)
    })

    it.runIf(controlled)('respects controlled value ownership', async () => {
      const initial = formatImageCropValue(defaultCropForImage(sampleImage))
      const onValueChange = vi.fn()
      await start({ name: 'avatar', value: initial, onValueChange })
      button('rotate-right').click()
      await settle()
      expect(onValueChange).toHaveBeenCalledOnce()
      expect(parsed()?.rotation).toBe(0)

      const accepted = onValueChange.mock.calls[0]![0] as string
      await app!.update({ name: 'avatar', value: accepted, onValueChange })
      await settle()
      expect(parsed()?.rotation).toBe(90)
    })
  })
}
