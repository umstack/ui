import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BarcodeScannerOptions, BarcodeScanResult } from '../src/barcode-scanner.js'
import type { MediaFakes } from './media-fakes.js'
import {
  chooseFile,
  createFakeDevice,
  createPendingDevice,
  hidePage,
  installMediaFakes,
  leavePage,
  pictureFile,
  refusingDevice,
  submittedValue,
} from './media-fakes.js'

export interface BarcodeScannerContractProps extends Omit<BarcodeScannerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
  onScan?: (result: BarcodeScanResult) => void
}

export interface BarcodeScannerHarness {
  update(props: BarcodeScannerContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

const code = (rawValue: string): BarcodeScanResult => ({ rawValue, format: 'qr_code' })

export function barcodeScannerContract(
  adapter: string,
  mount: (host: HTMLElement, props: BarcodeScannerContractProps) => BarcodeScannerHarness | Promise<BarcodeScannerHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} BarcodeScanner`, () => {
    let host: HTMLElement
    let app: BarcodeScannerHarness | undefined
    let fakes: MediaFakes
    const form = () => host.querySelector('form')!
    const part = <T extends Element = HTMLElement>(cls: string) => host.querySelector<T>(`.barcode-scanner-${cls}`)!
    const input = () => part<HTMLInputElement>('input')
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`.barcode-scanner-button[data-action="${action}"]`)!
    const submitted = () => submittedValue(form(), 'code')
    const settle = async (ms = 0) => {
      await app?.flush()
      await vi.advanceTimersByTimeAsync(ms)
      for (let round = 0; round < 2; round++) {
        await app?.flush()
        await vi.advanceTimersByTimeAsync(0)
      }
      await app?.flush()
    }
    const press = async (action: string) => {
      button(action).click()
      await settle()
    }
    const type = async (text: string) => {
      input().value = text
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
    }
    const start = async (props: BarcodeScannerContractProps) => {
      app = await mount(host, { name: 'code', scanInterval: 100, ...props })
      await settle()
      return app
    }
    const change = async (props: BarcodeScannerContractProps) => {
      await app!.update({ name: 'code', scanInterval: 100, ...props })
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
      vi.unstubAllGlobals()
      vi.useRealTimers()
    })

    it('says plainly that this browser cannot scan, offers no dead buttons, and still takes a typed code', async () => {
      const seen: [string, FormDataEntryValue | null][] = []
      await start({ label: 'Parcel barcode', onValueChange: value => seen.push([value, submitted()]) })
      expect(part('hint').textContent).toContain('This browser cannot read codes')
      expect(input().getAttribute('aria-describedby')).toContain(part('hint').id)
      expect([button('scan').hidden, button('image').hidden]).toEqual([true, true])

      await type('4820001234567')
      expect(submitted()).toBe('4820001234567')
      expect(seen).toEqual([['4820001234567', '4820001234567']])
      await press('clear')
      expect(submitted()).toBe('')
    })

    it('uses the browser detector only when it really supports the wanted formats', async () => {
      const detect = vi.fn(async () => [code('NATIVE')])
      const made = vi.fn()
      const stub = (formats: string[]) => vi.stubGlobal('BarcodeDetector', class {
        static getSupportedFormats = async () => formats
        constructor(options: unknown) { made(options) }
        detect = detect
      })
      // The class also exists on systems that have no decoder at all.
      stub([])
      await start({})
      expect(button('scan').hidden).toBe(true)
      await app!.destroy()

      stub(['qr_code', 'ean_13'])
      const device = createFakeDevice()
      await start({ mediaProvider: device.provider, formats: ['qr_code', 'pdf417'] })
      expect([button('scan').hidden, part('hint').hidden]).toEqual([false, true])
      await press('scan')
      await settle(100)
      expect(submitted()).toBe('NATIVE')
      expect(made).toHaveBeenCalledWith({ formats: ['qr_code'] })
    })

    it('scans with the decoder of the application, reports the code, and stops the camera', async () => {
      const device = createFakeDevice()
      const events: string[] = []
      let results: BarcodeScanResult[] = []
      const detect = vi.fn(async () => results)
      await start({
        mediaProvider: device.provider,
        detect,
        onValueChange: value => events.push(`value ${value} ${String(submitted())} ${device.liveCount()}`),
        onScan: result => events.push(`scan ${result.rawValue} ${result.format}`),
      })
      expect(device.getUserMedia).not.toHaveBeenCalled()
      await press('scan')
      expect(part('viewport').hidden).toBe(false)
      expect(part('status').textContent).toContain('Camera active')
      await settle(100)
      expect(events).toEqual([])

      results = [code('QR-KYIV-2026')]
      await settle(100)
      expect(events).toEqual(['value QR-KYIV-2026 QR-KYIV-2026 0', 'scan QR-KYIV-2026 qr_code'])
      expect(part('viewport').hidden).toBe(true)
      expect(part('status').textContent).toBe('Scanned code: QR-KYIV-2026')
      const looks = detect.mock.calls.length
      await settle(1000)
      expect(detect).toHaveBeenCalledTimes(looks)
    })

    it('treats a scanned value as plain text', async () => {
      const open = vi.fn()
      vi.stubGlobal('open', open)
      const text = '<img src=x onerror=alert(1)>\njavascript:alert(1)'
      await start({ mediaProvider: createFakeDevice().provider, detect: async () => [code(text)] })
      await press('scan')
      await settle(100)
      // A text field has one line, so what is reported and what is sent stay equal.
      expect(submitted()).toBe(text.replace('\n', ''))
      expect(host.querySelectorAll('img, a, script')).toHaveLength(0)
      expect(open).not.toHaveBeenCalled()
    })

    it('reports a code once while it stays in view during a continuous scan', async () => {
      const device = createFakeDevice()
      const scanned: string[] = []
      const views = [[code('A')], [code('A')], [code('B')], [], [code('B')]]
      await start({ mediaProvider: device.provider, continuous: true, detect: async () => views.shift() ?? [], onScan: result => scanned.push(result.rawValue) })
      await press('scan')
      for (let look = 0; look < 6; look++) await settle(100)
      expect(scanned).toEqual(['A', 'B', 'B'])
      expect(device.liveCount()).toBe(1)
      await press('stop')
      expect(device.liveCount()).toBe(0)
    })

    it('stops the camera on stop, reset, read-only, disable, page hide, and unmount', async () => {
      const device = createFakeDevice()
      const props = { mediaProvider: device.provider, detect: async () => [] }
      await start(props)
      const endings: [string, () => unknown][] = [
        ['stop', () => press('stop')],
        ['reset', () => form().reset()],
        ['read-only', () => change({ ...props, readOnly: true })],
        ['disabled', () => change({ ...props, disabled: true })],
        ['page left', () => leavePage()],
        ['page hidden', () => hidePage()()],
      ]
      for (const [name, end] of endings) {
        await change(props)
        await press('scan')
        expect(device.liveCount(), `${name}: before`).toBe(1)
        await end()
        await settle()
        expect(device.liveCount(), name).toBe(0)
        expect(part('viewport').hidden, name).toBe(true)
        expect(part<HTMLVideoElement>('video').srcObject, name).toBeNull()
      }
      await change(props)
      await press('scan')
      await app!.destroy()
      app = undefined
      expect(device.liveCount()).toBe(0)
    })

    it('stops a camera that is allowed too late', async () => {
      const device = createPendingDevice()
      await start({ mediaProvider: device.provider, detect: async () => [] })
      button('scan').click()
      button('scan').click()
      await settle()
      expect(device.getUserMedia).toHaveBeenCalledOnce()
      await press('stop')
      const afterStop = device.answers[0]!.allow()
      await settle()
      expect(afterStop.live()).toBe(false)

      await press('scan')
      await app!.destroy()
      app = undefined
      const afterUnmount = device.answers[1]!.allow()
      await vi.advanceTimersByTimeAsync(0)
      expect(afterUnmount.live()).toBe(false)
    })

    it('ignores a code that was found after a reset', async () => {
      let answer!: (results: BarcodeScanResult[]) => void
      const onScan = vi.fn()
      const detect = () => new Promise<BarcodeScanResult[]>(resolve => { answer = resolve })
      await start({ mediaProvider: createFakeDevice().provider, detect, onScan })
      await press('scan')
      await settle(100)
      form().reset()
      await settle()
      answer([code('LATE')])
      await settle()

      chooseFile(part('file'), pictureFile('label.png'))
      await settle()
      form().reset()
      await settle()
      answer([code('LATE')])
      await settle()
      expect(submitted()).toBe('')
      expect(onScan).not.toHaveBeenCalled()
    })

    it('reads a code from a picture and says when there is none', async () => {
      let results: BarcodeScanResult[] = []
      const picture = pictureFile('label.png')
      const detect = vi.fn(async () => results)
      await start({ detect })
      chooseFile(part('file'), picture)
      await settle()
      expect(detect).toHaveBeenCalledExactlyOnceWith(picture)
      expect(part('device-error').textContent).toBe('No barcode or QR code was found in that image.')

      results = [code('FROM-FILE')]
      chooseFile(part('file'), picture)
      await settle()
      expect(submitted()).toBe('FROM-FILE')
      expect(part('device-error').hidden).toBe(true)
    })

    it('explains why there is no camera and keeps typing possible', async () => {
      const getUserMedia = vi.fn()
      const detect = async () => []
      await start({ mediaProvider: { isSecureContext: false, getUserMedia }, detect })
      await press('scan')
      expect(getUserMedia).not.toHaveBeenCalled()
      expect(part('device-error').textContent).toContain('HTTPS')
      await change({ mediaProvider: refusingDevice('NotAllowedError'), detect })
      await press('scan')
      expect(part('device-error').textContent).toContain('denied')
      await type('BY-HAND')
      expect(submitted()).toBe('BY-HAND')
      expect(part('device-error').hidden).toBe(true)
    })

    it('requires a code, restores the default on reset, and leaves a disabled field out', async () => {
      await start({ label: 'Штрихкод', required: true, detect: async () => [], labels: { startScan: 'Сканувати камерою' } })
      expect(button('scan').textContent?.trim()).toBe('Сканувати камерою')
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part('error').textContent).toBe('Scan or type a code.')

      await app!.destroy()
      await start({ defaultValue: 'ABC-1' })
      await type('CHANGED')
      form().reset()
      await settle()
      expect(submitted()).toBe('ABC-1')
      await change({ defaultValue: 'ABC-1', disabled: true })
      expect(submitted()).toBeNull()
      await change({ defaultValue: 'ABC-1', readOnly: true })
      expect(submitted()).toBe('ABC-1')
      expect(input().readOnly).toBe(true)
    })

    it('keeps the focus in the field when the pressed button goes away', async () => {
      await start({ mediaProvider: createFakeDevice().provider, detect: async () => [] })
      button('scan').focus()
      await press('scan')
      expect(document.activeElement).toBe(button('stop'))
      await press('stop')
      expect(document.activeElement).toBe(button('scan'))
    })

    it.runIf(controlled)('sends only what the owner of a controlled value accepts', async () => {
      const onValueChange = vi.fn()
      await start({ value: 'INIT-1', onValueChange })
      await type('NEXT-2')
      expect(onValueChange).toHaveBeenCalledWith('NEXT-2')
      expect(submitted()).toBe('INIT-1')
      await change({ value: 'NEXT-2', onValueChange })
      expect(submitted()).toBe('NEXT-2')
    })
  })
}
