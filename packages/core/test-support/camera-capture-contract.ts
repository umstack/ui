import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CameraCaptureOptions } from '../src/camera-capture.js'
import type { MediaDeviceProvider } from '../src/media-device.js'

export interface CameraCaptureContractProps extends Omit<CameraCaptureOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
}

export interface CameraCaptureHarness {
  update(props: CameraCaptureContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

const samplePhoto = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2dIAAAAASUVORK5CYII='

function createFakeStream() {
  const stop = vi.fn()
  const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream
  return { stream, stop }
}

export function cameraCaptureContract(
  adapter: string,
  mount: (host: HTMLElement, props: CameraCaptureContractProps) => CameraCaptureHarness | Promise<CameraCaptureHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} CameraCapture`, () => {
    let host: HTMLElement
    let app: CameraCaptureHarness | undefined
    const form = () => host.querySelector('form')!
    const part = <T extends Element = HTMLElement>(cls: string) => host.querySelector<T>(`.camera-capture-${cls}`)!
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`.camera-capture-button[data-action="${action}"]`)!
    const submitted = () => new FormData(form()).get('photo')
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const start = async (props: CameraCaptureContractProps) => {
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

    it('requests camera only after user click, captures a photo, submits before callback, and stops tracks', async () => {
      const { stream, stop } = createFakeStream()
      const getUserMedia = vi.fn().mockResolvedValue(stream)
      const provider: MediaDeviceProvider = { isSecureContext: true, getUserMedia }
      const seen: Array<[string, FormDataEntryValue | null]> = []

      await start({
        name: 'photo',
        label: 'ID photo',
        mediaProvider: provider,
        captureFrame: () => samplePhoto,
        onValueChange: value => seen.push([value, submitted()]),
      })
      // Never requests camera on mount!
      expect(getUserMedia).not.toHaveBeenCalled()

      button('open').click()
      await settle()
      expect(getUserMedia).toHaveBeenCalledOnce()
      expect(part<HTMLVideoElement>('video').hidden).toBe(false)

      button('snap').click()
      await settle()
      expect(stop).toHaveBeenCalledOnce()
      expect(submitted()).toBe(samplePhoto)
      expect(seen).toEqual([[samplePhoto, samplePhoto]])
      expect(part('status').textContent).toBe('Photo captured')

      button('remove').click()
      await settle()
      expect(submitted()).toBe('')
    })

    it('stops active camera tracks on close and on unmount', async () => {
      const first = createFakeStream()
      const second = createFakeStream()
      const getUserMedia = vi.fn().mockResolvedValueOnce(first.stream).mockResolvedValueOnce(second.stream)
      await start({ name: 'photo', mediaProvider: { isSecureContext: true, getUserMedia } })

      button('open').click()
      await settle()
      button('close').click()
      await settle()
      expect(first.stop).toHaveBeenCalledOnce()

      button('open').click()
      await settle()
      await app!.destroy()
      app = undefined
      expect(second.stop).toHaveBeenCalledOnce()
    })

    it('handles refusal, missing device, and insecure page while keeping file upload fallback available', async () => {
      const insecureGet = vi.fn()
      await start({ name: 'photo', mediaProvider: { isSecureContext: false, getUserMedia: insecureGet } })
      button('open').click()
      await settle()
      expect(insecureGet).not.toHaveBeenCalled()
      expect(part('device-error').textContent).toContain('HTTPS')
      expect(button('upload').disabled).toBe(false)

      await app!.update({
        name: 'photo',
        mediaProvider: {
          isSecureContext: true,
          getUserMedia: vi.fn().mockRejectedValue(Object.assign(new Error('denied'), { name: 'NotAllowedError' })),
        },
      })
      await settle()
      button('open').click()
      await settle()
      expect(part('device-error').textContent).toContain('denied')

      await app!.update({
        name: 'photo',
        mediaProvider: {
          isSecureContext: true,
          getUserMedia: vi.fn().mockRejectedValue(Object.assign(new Error('none'), { name: 'NotFoundError' })),
        },
      })
      await settle()
      button('open').click()
      await settle()
      expect(part('device-error').textContent).toContain('No camera')
    })

    it('validates required photo, resets cleanly, respects disabled/readOnly, and renders Ukrainian labels', async () => {
      await start({
        name: 'photo',
        label: 'Фото',
        required: true,
        labels: { openCamera: 'Відкрити камеру', uploadPhoto: 'Завантажити фото' },
      })
      expect(button('open').textContent?.trim()).toBe('Відкрити камеру')
      expect(button('upload').textContent?.trim()).toBe('Завантажити фото')
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part('error').textContent).toBe('Take or upload a photo.')

      await app!.update({ name: 'photo', defaultValue: samplePhoto, disabled: true })
      form().reset()
      await settle()
      expect(submitted()).toBeNull()

      await app!.update({ name: 'photo', defaultValue: samplePhoto, readOnly: true })
      await settle()
      expect(submitted()).toBe(samplePhoto)
      expect(button('open').disabled).toBe(true)
    })

    it.runIf(controlled)('respects controlled value ownership', async () => {
      const { stream } = createFakeStream()
      const onValueChange = vi.fn()
      await start({
        name: 'photo',
        value: '',
        mediaProvider: { isSecureContext: true, getUserMedia: vi.fn().mockResolvedValue(stream) },
        captureFrame: () => samplePhoto,
        onValueChange,
      })
      button('open').click()
      await settle()
      button('snap').click()
      await settle()
      expect(onValueChange).toHaveBeenCalledWith(samplePhoto)
      expect(submitted()).toBe('')

      await app!.update({ name: 'photo', value: samplePhoto, onValueChange })
      await settle()
      expect(submitted()).toBe(samplePhoto)
    })
  })
}
