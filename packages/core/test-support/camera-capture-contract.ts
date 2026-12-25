import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CameraCaptureOptions } from '../src/camera-capture.js'
import type { MediaFakes } from './media-fakes.js'
import {
  chooseFile,
  createFakeDevice,
  createPendingDevice,
  hidePage,
  installMediaFakes,
  leavePage,
  namedPicture,
  pictureFile,
  readDrawing,
  refusingDevice,
  submittedValue,
} from './media-fakes.js'

export interface CameraCaptureContractProps extends Omit<CameraCaptureOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: File | null) => void
}

export interface CameraCaptureHarness {
  update(props: CameraCaptureContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export function cameraCaptureContract(
  adapter: string,
  mount: (host: HTMLElement, props: CameraCaptureContractProps) => CameraCaptureHarness | Promise<CameraCaptureHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} CameraCapture`, () => {
    let host: HTMLElement
    let app: CameraCaptureHarness | undefined
    let fakes: MediaFakes
    const form = () => host.querySelector('form')!
    const part = <T extends Element = HTMLElement>(cls: string) => host.querySelector<T>(`.camera-capture-${cls}`)!
    const file = () => part<HTMLInputElement>('file')
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`.camera-capture-button[data-action="${action}"]`)!
    const shown = (action: string) => !button(action).hidden
    const submitted = () => submittedValue(form(), 'photo')
    const settle = async () => {
      for (let round = 0; round < 3; round++) {
        await app?.flush()
        await vi.advanceTimersByTimeAsync(0)
      }
      await app?.flush()
    }
    const press = async (action: string) => {
      button(action).click()
      await settle()
    }
    const start = async (props: CameraCaptureContractProps) => {
      app = await mount(host, { name: 'photo', ...props })
      await settle()
      return app
    }
    const change = async (props: CameraCaptureContractProps) => {
      await app!.update({ name: 'photo', ...props })
      await settle()
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      fakes = installMediaFakes()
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

    it('asks for the camera only after a press, takes a JPEG file, sends it before the callback, and stops the camera', async () => {
      const device = createFakeDevice()
      const seen: [File | null, FormDataEntryValue | null, number][] = []
      await start({
        label: 'ID photo',
        mediaProvider: device.provider,
        onValueChange: value => seen.push([value, submitted(), device.liveCount()]),
      })
      expect(device.getUserMedia).not.toHaveBeenCalled()
      expect(submitted()).toBeNull()

      await press('open')
      expect(device.getUserMedia).toHaveBeenCalledOnce()
      expect(part<HTMLVideoElement>('video').hidden).toBe(false)
      expect(part<HTMLVideoElement>('video').srcObject).toBe(device.streams[0]!.stream)
      expect(part('status').textContent).toBe('Camera is active')

      // The camera has no picture yet: nothing black is saved and the camera stays on for another try.
      await press('snap')
      expect(seen).toEqual([])
      expect(part('error').textContent).toBe('The photo could not be taken. Try again.')
      expect(device.liveCount()).toBe(1)

      fakes.setVideoSize(4, 2)
      await press('snap')
      const photo = submitted() as File
      expect([photo.name, photo.type]).toEqual(['photo.jpg', 'image/jpeg'])
      expect((await readDrawing(photo)).pixels).toEqual(['a1 b1 c1 d1', 'a2 b2 c2 d2'])
      expect(seen).toEqual([[photo, photo, 0]])
      expect(part('status').textContent).toBe('Photo captured')
      expect(part('error').hidden).toBe(true)
      expect(part<HTMLImageElement>('preview').getAttribute('src')).toBe(fakes.liveUrls()[0])

      await press('remove')
      expect(submitted()).toBeNull()
      expect(seen.at(-1)).toEqual([null, null, 0])
      expect(fakes.liveUrls()).toEqual([])
    })

    it('stops the camera on close, reset, read-only, disable, page hide, and unmount', async () => {
      const device = createFakeDevice()
      const props = { mediaProvider: device.provider }
      await start(props)

      const endings: [string, () => unknown][] = [
        ['close', () => press('close')],
        ['reset', () => form().reset()],
        ['read-only', () => change({ ...props, readOnly: true })],
        ['disabled', () => change({ ...props, disabled: true })],
        ['page left', () => leavePage()],
        ['page hidden', () => hidePage()()],
      ]
      for (const [name, end] of endings) {
        await change(props)
        await press('open')
        expect(device.liveCount(), `${name}: before`).toBe(1)
        await end()
        await settle()
        expect(device.liveCount(), name).toBe(0)
        expect(part<HTMLVideoElement>('video').srcObject, name).toBeNull()
        expect(part<HTMLVideoElement>('video').hidden, name).toBe(true)
      }

      await change(props)
      await press('open')
      await app!.destroy()
      app = undefined
      expect(device.liveCount()).toBe(0)
    })

    it('stops a camera that is allowed too late', async () => {
      const device = createPendingDevice()
      await start({ mediaProvider: device.provider })
      button('open').click()
      button('open').click()
      await settle()
      expect(device.getUserMedia).toHaveBeenCalledOnce()
      expect(part('status').textContent).toBe('Requesting camera access…')

      form().reset()
      await settle()
      const afterReset = device.answers[0]!.allow()
      await settle()
      expect(afterReset.live()).toBe(false)
      expect(part<HTMLVideoElement>('video').hidden).toBe(true)

      await press('open')
      await press('close')
      const afterClose = device.answers[1]!.allow()
      await settle()
      expect(afterClose.live()).toBe(false)

      // The prompt of a phone may hide the page. That is not a reason to give up.
      await press('open')
      const show = hidePage()
      const allowed = device.answers[2]!.allow()
      show()
      await settle()
      expect(allowed.live()).toBe(true)
      await press('close')

      await press('open')
      await app!.destroy()
      app = undefined
      const afterUnmount = device.answers[3]!.allow()
      await vi.advanceTimersByTimeAsync(0)
      expect(afterUnmount.live()).toBe(false)
    })

    it('shows that the camera is off when the device disappears', async () => {
      const device = createFakeDevice()
      await start({ mediaProvider: device.provider })
      await press('open')
      device.streams[0]!.end()
      await settle()
      expect(part<HTMLVideoElement>('video').hidden).toBe(true)
      expect(shown('open')).toBe(true)
      expect(part('status').textContent).toBe('Camera closed')
    })

    it('switches between the two cameras with one of them on at a time', async () => {
      const device = createFakeDevice()
      await start({ mediaProvider: device.provider, facingMode: 'user' })
      await press('open')
      await press('switch')
      expect(device.getUserMedia.mock.calls.map(([wish]) => (wish.video as MediaTrackConstraints).facingMode)).toEqual(['user', 'environment'])
      expect(device.streams.map(entry => entry.live())).toEqual([false, true])
      expect(part<HTMLVideoElement>('video').srcObject).toBe(device.streams[1]!.stream)
      expect(part<HTMLVideoElement>('video').dataset.facing).toBe('environment')
    })

    it('explains why there is no camera and keeps upload available', async () => {
      const getUserMedia = vi.fn()
      await start({ mediaProvider: { isSecureContext: false, getUserMedia } })
      await press('open')
      expect(getUserMedia).not.toHaveBeenCalled()
      expect(part('device-error').textContent).toContain('HTTPS')
      expect(file().getAttribute('aria-describedby')).toContain(part('device-error').id)
      expect(button('upload').disabled).toBe(false)

      for (const [name, text] of [['NotAllowedError', 'denied'], ['NotFoundError', 'No camera'], ['NotReadableError', 'in use'], ['AbortError', 'Could not open']]) {
        await change({ mediaProvider: refusingDevice(name!) })
        await press('open')
        expect(part('device-error').textContent, name).toContain(text)
      }
    })

    it('sends a chosen file unchanged, refuses other files, and stops the camera', async () => {
      const device = createFakeDevice()
      const onValueChange = vi.fn()
      await start({ mediaProvider: device.provider, maxSize: 40, onValueChange })
      // `capture` would skip the photo library of a phone.
      expect(file().hasAttribute('capture')).toBe(false)
      await press('open')
      const chosen = pictureFile('beach.jpg', namedPicture(2, 2), 'image/jpeg')
      chooseFile(file(), chosen)
      await settle()
      expect(submitted()).toBe(chosen)
      expect(onValueChange).toHaveBeenLastCalledWith(chosen)
      expect(device.liveCount()).toBe(0)

      chooseFile(file(), new File(['text'], 'notes.txt', { type: 'text/plain' }))
      await settle()
      expect(part('error').textContent).toBe('Choose a valid image file.')
      chooseFile(file(), new File(['x'.repeat(41)], 'large.png', { type: 'image/png' }))
      await settle()
      expect(part('error').textContent).toContain('larger than 40')
      expect(submitted()).toBe(chosen)
      expect(onValueChange).toHaveBeenCalledOnce()
    })

    it('makes a large photo smaller with maxDimension and holds the form until it is ready', async () => {
      await start({ maxDimension: 1000 })
      chooseFile(file(), pictureFile('large.jpg', namedPicture(4000, 3000), 'image/jpeg'))
      expect(form().checkValidity()).toBe(false)
      expect(submitted()).toBeNull()
      await settle()
      expect(form().checkValidity()).toBe(true)
      const photo = submitted() as File
      expect([photo.name, photo.type]).toEqual(['large.jpg', 'image/jpeg'])
      expect(await readDrawing(photo)).toMatchObject({ width: 1000, height: 750 })
      // Only the address of the shown photo is left.
      expect(fakes.liveUrls()).toHaveLength(1)
    })

    it('keeps a stored photo until it is replaced or removed, and marks the removal with an empty file', async () => {
      await start({ src: '/photos/7.jpg', required: true })
      expect(part<HTMLImageElement>('preview').getAttribute('src')).toBe('/photos/7.jpg')
      expect(submitted()).toBeNull()
      expect(form().checkValidity()).toBe(true)

      await press('remove')
      const removed = submitted() as File
      expect([removed.name, removed.size]).toEqual(['', 0])
      expect(form().checkValidity()).toBe(false)

      form().reset()
      await settle()
      expect(submitted()).toBeNull()
      expect(part<HTMLImageElement>('preview').getAttribute('src')).toBe('/photos/7.jpg')

      await change({ src: 'javascript:alert(1)' })
      expect(part<HTMLImageElement>('preview').hidden).toBe(true)
      expect(part<HTMLImageElement>('preview').hasAttribute('src')).toBe(false)
    })

    it('requires a photo, restores the default on reset, and leaves a disabled field out', async () => {
      const original = pictureFile('original.png', namedPicture(2, 2))
      await start({ label: 'Фото', required: true, labels: { openCamera: 'Відкрити камеру', required: 'Додайте фото.' } })
      expect(button('open').textContent?.trim()).toBe('Відкрити камеру')
      expect(part('error').hidden).toBe(true)
      expect(form().checkValidity()).toBe(false)
      expect(file().validationMessage).toBe('Додайте фото.')
      await settle()
      expect(part('error').textContent).toBe('Додайте фото.')
      expect(file().getAttribute('aria-describedby')).toContain(part('error').id)

      form().noValidate = true
      await settle()
      expect([file().required, file().getAttribute('aria-required')]).toEqual([false, 'true'])
      form().noValidate = false

      // Nobody can fill a read-only field, so it must not stop the form.
      await change({ required: true, readOnly: true })
      expect(form().checkValidity()).toBe(true)

      await change({ defaultValue: original })
      form().reset()
      await settle()
      expect(submitted()).toBe(original)
      const fieldset = document.createElement('fieldset')
      fieldset.disabled = true
      form().append(fieldset)
      fieldset.append(...[...form().children].filter(child => child !== fieldset))
      expect(submitted()).toBeNull()
      form().append(...fieldset.children)

      await change({ defaultValue: original, disabled: true })
      expect(submitted()).toBeNull()
      await change({ defaultValue: original, readOnly: true })
      expect(submitted()).toBe(original)
      expect(button('open').disabled).toBe(true)
      const click = new MouseEvent('click', { bubbles: true, cancelable: true })
      file().dispatchEvent(click)
      expect(click.defaultPrevented).toBe(true)
    })

    it('keeps the focus in the field when the pressed button goes away', async () => {
      await start({ mediaProvider: createFakeDevice().provider })
      button('open').focus()
      await press('open')
      expect(document.activeElement).toBe(button('snap'))
      fakes.setVideoSize(2, 2)
      await press('snap')
      expect(document.activeElement).toBe(button('retake'))
    })

    it.runIf(controlled)('shows and sends only what the owner of a controlled value accepts', async () => {
      const onValueChange = vi.fn()
      const chosen = pictureFile('new.png', namedPicture(2, 2))
      await start({ value: null, onValueChange })
      chooseFile(file(), chosen)
      await settle()
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(chosen)
      expect(submitted()).toBeNull()

      await change({ value: chosen, onValueChange })
      expect(submitted()).toBe(chosen)
      expect(fakes.liveUrls()).toHaveLength(1)
      await change({ value: null, onValueChange })
      expect(fakes.liveUrls()).toHaveLength(0)
    })

    it('frees the address of the photo on unmount', async () => {
      await start({ defaultValue: pictureFile('original.png', namedPicture(2, 2)) })
      expect(fakes.liveUrls()).toHaveLength(1)
      expect(part<HTMLImageElement>('preview').getAttribute('src')).toBe(fakes.liveUrls()[0])
      await app!.destroy()
      app = undefined
      expect(fakes.liveUrls()).toEqual([])
    })
  })
}
