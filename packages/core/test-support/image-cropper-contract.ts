import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ImageCropperOptions, ImageCropValue } from '../src/image-cropper.js'
import type { MediaFakes } from './media-fakes.js'
import { chooseFile, installMediaFakes, namedPicture, pictureFile, readDrawing, submittedValue } from './media-fakes.js'

export interface ImageCropperContractProps extends Omit<ImageCropperOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: ImageCropValue | null) => void
}

export interface ImageCropperHarness {
  update(props: ImageCropperContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export function imageCropperContract(
  adapter: string,
  mount: (host: HTMLElement, props: ImageCropperContractProps) => ImageCropperHarness | Promise<ImageCropperHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} ImageCropper`, () => {
    let host: HTMLElement
    let app: ImageCropperHarness | undefined
    let fakes: MediaFakes
    const form = () => host.querySelector('form')!
    const part = <T extends Element = HTMLElement>(cls: string) => host.querySelector<T>(`.image-cropper-${cls}`)!
    const file = () => part<HTMLInputElement>('file')
    const image = () => part<HTMLImageElement>('image')
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`.image-cropper-button[data-action="${action}"]`)!
    const submitted = () => submittedValue(form(), 'avatar')
    const pixels = async () => (await readDrawing(submitted())).pixels
    const settle = async () => {
      for (let round = 0; round < 3; round++) {
        await app?.flush()
        fakes.loadPictures()
        await vi.advanceTimersByTimeAsync(0)
      }
      await app?.flush()
    }
    const press = async (action: string) => {
      button(action).click()
      await settle()
    }
    const key = async (name: string, shiftKey = false) => {
      part('frame').dispatchEvent(new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }))
      await settle()
    }
    const slide = async (side: 'width' | 'height', percent: number) => {
      const slider = host.querySelector<HTMLInputElement>(`.image-cropper-size[data-side="${side}"]`)!
      slider.value = String(percent)
      slider.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
    }
    /** Drags across the picture box, which is 100 x 100 on the page. */
    const drag = async (target: Element, dx: number, dy: number) => {
      part('canvas').getBoundingClientRect = () => new DOMRect(0, 0, 100, 100)
      part('frame').setPointerCapture = () => {}
      const fire = (type: string, x: number, y: number) => target.dispatchEvent(
        Object.assign(new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y }), { pointerId: 1 }),
      )
      fire('pointerdown', 50, 50)
      fire('pointermove', 50 + dx / 2, 50 + dy / 2)
      fire('pointermove', 50 + dx, 50 + dy)
      fire('pointerup', 50 + dx, 50 + dy)
      await settle()
    }
    const start = async (props: ImageCropperContractProps) => {
      app = await mount(host, { name: 'avatar', ...props })
      await settle()
      return app
    }
    const change = async (props: ImageCropperContractProps) => {
      await app!.update({ name: 'avatar', ...props })
      await settle()
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      fakes = installMediaFakes()
      fakes.publish('/stored.png', namedPicture(4, 2))
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      fakes.restore()
      vi.useRealTimers()
    })

    it('sends exactly the pixels inside the frame, rotated and mirrored as shown', async () => {
      const seen: [ImageCropValue | null, FormDataEntryValue | null][] = []
      await start({ label: 'Profile photo', onValueChange: value => seen.push([value, submitted()]) })
      const group = host.querySelector('.image-cropper')!
      expect(document.getElementById(group.getAttribute('aria-labelledby')!)?.textContent?.trim()).toBe('Profile photo')
      expect(submitted()).toBeNull()

      const chosen = pictureFile('team.jpg', namedPicture(4, 2), 'image/jpeg')
      chooseFile(file(), chosen)
      await settle()
      expect(seen).toHaveLength(1)
      expect(seen[0]![0]).toMatchObject({ source: chosen, x: 0, y: 0, width: 1, height: 1, rotation: 0, flipX: false })
      const sent = submitted() as File
      expect([sent.name, sent.type]).toEqual(['team.jpg', 'image/jpeg'])
      expect(await pixels()).toEqual(['a1 b1 c1 d1', 'a2 b2 c2 d2'])

      await slide('width', 50)
      expect(part('result').textContent).toBe('2 × 2 px')
      expect(await pixels()).toEqual(['b1 c1', 'b2 c2'])
      await key('ArrowLeft')
      expect(await pixels()).toEqual(['a1 b1', 'a2 b2'])

      // Clockwise: the left column becomes the top row, read from the bottom.
      await press('rotate-right')
      expect(part('status').textContent).toBe('Rotated to 90°')
      expect(await pixels()).toEqual(['a2 a1', 'b2 b1'])
      await press('flip')
      expect(await pixels()).toEqual(['a1 a2', 'b1 b2'])
      await press('rotate-right')
      expect(await pixels()).toEqual(['b1 a1', 'b2 a2'])
      expect(seen.at(-1)![1]).toBeInstanceOf(File)

      await press('reset')
      expect(await pixels()).toEqual(['a1 b1 c1 d1', 'a2 b2 c2 d2'])
    })

    it('puts the frame on screen over the same part that is saved', async () => {
      await start({ src: '/stored.png' })
      await slide('width', 25)
      await key('ArrowRight', true)
      const { style } = part('frame')
      expect([style.insetInlineStart, style.inlineSize, style.insetBlockStart, style.blockSize]).toEqual(['75%', '25%', '0%', '100%'])
      expect(await pixels()).toEqual(['d1', 'd2'])
      await press('rotate-left')
      expect(part('canvas').style.getPropertyValue('--image-cropper-ratio')).toBe('0.5')
      expect(image().style.transform).toBe('rotate(270deg)')
      expect(await pixels()).toEqual(['d1 d2'])
    })

    it('moves and resizes with the pointer and the keyboard, the same way in right-to-left pages', async () => {
      host.dir = 'rtl'
      await start({ src: '/stored.png' })
      await slide('width', 50)
      expect(part('canvas').dir).toBe('ltr')
      await key('ArrowRight')
      expect(await pixels()).toEqual(['c1 d1', 'c2 d2'])
      await drag(part('frame'), -50, 0)
      expect(await pixels()).toEqual(['a1 b1', 'a2 b2'])
      await drag(part('handle'), 25, -50)
      expect(await pixels()).toEqual(['a1 b1 c1'])
      await key('ArrowDown')
      expect(await pixels()).toEqual(['a2 b2 c2'])
    })

    it('moves the frame to a click on the picture, for people who cannot drag', async () => {
      await start({ src: '/stored.png' })
      await slide('width', 50)
      part('canvas').getBoundingClientRect = () => new DOMRect(0, 0, 100, 100)
      const click = async (target: Element, clientX: number) => {
        target.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX, clientY: 50 }))
        await settle()
      }
      await click(part('canvas'), 90)
      expect(await pixels()).toEqual(['c1 d1', 'c2 d2'])
      // The click that ends a drag lands on the frame and must not move it again.
      await click(part('frame'), 60)
      expect(await pixels()).toEqual(['c1 d1', 'c2 d2'])
      await click(part('canvas'), 5)
      expect(await pixels()).toEqual(['a1 b1', 'a2 b2'])
      await change({ src: '/stored.png', readOnly: true })
      await click(part('canvas'), 90)
      expect(part('frame').style.insetInlineStart).toBe('0%')
    })

    it('keeps the aspect ratio in pixels, also after a rotation', async () => {
      await start({ src: '/stored.png', aspectRatio: 1 })
      expect(host.querySelector<HTMLInputElement>('.image-cropper-size[data-side="height"]')!.closest('label')!.hidden).toBe(true)
      await press('rotate-right')
      await press('rotate-left')
      expect(await pixels()).toEqual(['b1 c1', 'b2 c2'])
      await press('rotate-right')
      expect(await readDrawing(submitted())).toMatchObject({ width: 2, height: 2 })
      await drag(part('handle'), 100, 100)
      expect(await readDrawing(submitted())).toMatchObject({ width: 2, height: 2 })
    })

    it('leaves an untouched stored picture alone and marks its removal with an empty file', async () => {
      const onValueChange = vi.fn()
      await start({ src: '/stored.png', required: true, onValueChange })
      expect(form().checkValidity()).toBe(true)
      expect(onValueChange).not.toHaveBeenCalled()
      // Saving the form again must not write a new copy of the same picture.
      expect(submitted()).toBeNull()
      await press('rotate-right')
      expect(submitted()).toBeInstanceOf(File)
      form().reset()
      await settle()
      expect(submitted()).toBeNull()
      onValueChange.mockClear()
      await press('remove')
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null)
      expect((submitted() as File).size).toBe(0)
      expect(form().checkValidity()).toBe(false)
      form().reset()
      await settle()
      expect(image().getAttribute('src')).toBe('/stored.png')
      await change({ src: 'javascript:alert(1)' })
      expect(image().hasAttribute('src')).toBe(false)
    })

    it('explains a picture from a site that forbids copies and does not lose the form', async () => {
      fakes.publish('https://other.example/a.png', namedPicture(4, 2), { open: false })
      const crop = { source: 'https://other.example/a.png', x: 0, y: 0, width: 0.5, height: 1, rotation: 0, flipX: false } as const
      await start({ src: 'https://other.example/a.png' })
      expect(part('error').textContent).toContain('another site')
      expect(image().hasAttribute('crossorigin')).toBe(false)
      expect(form().checkValidity()).toBe(true)
      await app!.destroy()
      // A crop of it cannot be made, and sending the form without it would lose the change silently.
      await start({ defaultValue: crop })
      expect(submitted()).toBeNull()
      expect(form().checkValidity()).toBe(false)
      expect(file().validationMessage).toContain('another site')
    })

    it('refuses files that are not pictures or too large and keeps the current one', async () => {
      const chosen = pictureFile('good.png', namedPicture(2, 2))
      await start({ maxSize: 40 })
      chooseFile(file(), chosen)
      await settle()
      for (const [bad, text] of [
        [new File(['x'], 'notes.txt', { type: 'text/plain' }), 'Choose a valid image file.'],
        // The name says picture, but the browser cannot read it.
        [pictureFile('broken.png'), 'Choose a valid image file.'],
        [new File(['x'.repeat(41)], 'large.png', { type: 'image/png' }), 'larger than 40'],
      ] as const) {
        chooseFile(file(), bad)
        await settle()
        expect(part('error').textContent, bad.name).toContain(text)
        expect(await pixels(), bad.name).toEqual(['a1 b1', 'a2 b2'])
      }
      expect(fakes.liveUrls()).toHaveLength(1)
    })

    it('makes a large result smaller and writes the wished type', async () => {
      await start({ maxDimension: 500, outputType: 'image/webp' })
      chooseFile(file(), pictureFile('huge.jpg', namedPicture(8000, 6000), 'image/jpeg'))
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(form().checkValidity()).toBe(true)
      expect([(submitted() as File).name, (submitted() as File).type]).toEqual(['huge.webp', 'image/webp'])
      expect(await readDrawing(submitted())).toMatchObject({ width: 500, height: 375 })
      await change({})
      const { width, height } = await readDrawing(submitted())
      // iOS returns an empty picture above 16.7 million pixels.
      expect(width * height).toBeLessThanOrEqual(16_777_216)
      expect(width / height).toBeCloseTo(4 / 3, 2)
    })

    it('requires a picture, restores the default on reset, and leaves a disabled field out', async () => {
      const crop: ImageCropValue = { source: '/stored.png', x: 0.5, y: 0, width: 0.5, height: 1, rotation: 0, flipX: false }
      await start({ label: 'Аватар', required: true, labels: { chooseImage: 'Обрати фото', required: 'Додайте фото.' } })
      expect(button('choose').textContent?.trim()).toBe('Обрати фото')
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part('error').textContent).toBe('Додайте фото.')
      form().noValidate = true
      await settle()
      expect([file().required, file().getAttribute('aria-required')]).toEqual([false, 'true'])
      form().noValidate = false
      await change({ required: true, readOnly: true })
      expect(form().checkValidity()).toBe(true)
      await app!.destroy()

      const onValueChange = vi.fn()
      await start({ defaultValue: crop, onValueChange })
      await press('flip')
      expect(await pixels()).toEqual(['d1 c1', 'd2 c2'])
      onValueChange.mockClear()
      const cancel = (event: Event) => event.preventDefault()
      form().addEventListener('reset', cancel)
      form().reset()
      await settle()
      expect(await pixels()).toEqual(['d1 c1', 'd2 c2'])
      form().removeEventListener('reset', cancel)
      form().reset()
      await settle()
      expect(await pixels()).toEqual(['c1 d1', 'c2 d2'])
      expect(onValueChange).not.toHaveBeenCalled()

      await change({ defaultValue: crop, disabled: true })
      expect(submitted()).toBeNull()
      await change({ defaultValue: crop, readOnly: true })
      expect(await pixels()).toEqual(['c1 d1', 'c2 d2'])
      await key('ArrowLeft')
      expect(await pixels()).toEqual(['c1 d1', 'c2 d2'])
      expect(button('flip').disabled).toBe(true)
    })

    it.runIf(controlled)('shows and sends only what the owner of a controlled value accepts', async () => {
      const crop: ImageCropValue = { source: '/stored.png', x: 0, y: 0, width: 0.5, height: 1, rotation: 0, flipX: false }
      const onValueChange = vi.fn()
      await start({ value: crop, onValueChange })
      await press('flip')
      expect(onValueChange).toHaveBeenCalledOnce()
      expect(await pixels()).toEqual(['a1 b1', 'a2 b2'])
      await change({ value: onValueChange.mock.calls[0]![0] as ImageCropValue, onValueChange })
      expect(await pixels()).toEqual(['b1 a1', 'b2 a2'])
    })

    it('frees the address of the picture on unmount', async () => {
      await start({})
      chooseFile(file(), pictureFile('a.png', namedPicture(2, 2)))
      await settle()
      expect(fakes.liveUrls()).toHaveLength(1)
      await app!.destroy()
      app = undefined
      expect(fakes.liveUrls()).toEqual([])
    })
  })
}
