import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BarcodeScannerOptions, BarcodeScanResult } from '../src/barcode-scanner.js'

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

function createFakeStream() {
  const stop = vi.fn()
  const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream
  return { stream, stop }
}

export function barcodeScannerContract(
  adapter: string,
  mount: (host: HTMLElement, props: BarcodeScannerContractProps) => BarcodeScannerHarness | Promise<BarcodeScannerHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} BarcodeScanner`, () => {
    let host: HTMLElement
    let app: BarcodeScannerHarness | undefined
    const form = () => host.querySelector('form')!
    const part = <T extends Element = HTMLElement>(cls: string) => host.querySelector<T>(`.barcode-scanner-${cls}`)!
    const input = () => part<HTMLInputElement>('input')
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`.barcode-scanner-button[data-action="${action}"]`)!
    const submitted = () => new FormData(form()).get('code')
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const start = async (props: BarcodeScannerContractProps) => {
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

    it('lets users type a code without a camera and submits before notifying onValueChange', async () => {
      const seen: Array<[string, FormDataEntryValue | null]> = []
      const getUserMedia = vi.fn()
      await start({
        name: 'code',
        label: 'Parcel barcode',
        mediaProvider: { isSecureContext: true, getUserMedia },
        onValueChange: value => seen.push([value, submitted()]),
      })
      expect(getUserMedia).not.toHaveBeenCalled()

      input().value = '4820001234567'
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(submitted()).toBe('4820001234567')
      expect(seen).toEqual([['4820001234567', '4820001234567']])

      button('clear').click()
      await settle()
      expect(submitted()).toBe('')
    })

    it('opens camera on click, scans a code via detector, notifies onScan, and stops tracks', async () => {
      const { stream, stop } = createFakeStream()
      const onScan = vi.fn()
      const onValueChange = vi.fn()
      await start({
        name: 'code',
        scanInterval: 100,
        mediaProvider: { isSecureContext: true, getUserMedia: vi.fn().mockResolvedValue(stream) },
        detect: async () => [{ rawValue: 'QR-KYIV-2026', format: 'qr_code' }],
        onValueChange,
        onScan,
      })

      button('scan').click()
      await settle()
      expect(part('viewport').hidden).toBe(false)

      await vi.advanceTimersByTimeAsync(120)
      await settle()
      expect(submitted()).toBe('QR-KYIV-2026')
      expect(onValueChange).toHaveBeenCalledWith('QR-KYIV-2026')
      expect(onScan).toHaveBeenCalledWith({ rawValue: 'QR-KYIV-2026', format: 'qr_code' })
      expect(stop).toHaveBeenCalledOnce()
      expect(part('viewport').hidden).toBe(true)
    })

    it('stops camera tracks on unmount and handles insecure/denied errors gracefully', async () => {
      const { stream, stop } = createFakeStream()
      await start({
        name: 'code',
        scanInterval: 500,
        mediaProvider: { isSecureContext: true, getUserMedia: vi.fn().mockResolvedValue(stream) },
        detect: async () => [],
      })
      button('scan').click()
      await settle()
      await app!.destroy()
      app = undefined
      expect(stop).toHaveBeenCalledOnce()

      const insecureGet = vi.fn()
      await start({
        name: 'code',
        mediaProvider: { isSecureContext: false, getUserMedia: insecureGet },
        detect: async () => [],
      })
      button('scan').click()
      await settle()
      expect(insecureGet).not.toHaveBeenCalled()
      expect(part('device-error').textContent).toContain('HTTPS')
      expect(input().disabled).toBe(false)
    })

    it('validates required code, resets, respects disabled/readOnly, and renders Ukrainian labels', async () => {
      await start({
        name: 'code',
        label: 'Штрихкод',
        required: true,
        labels: { startScan: 'Сканувати камерою', clear: 'Очистити' },
      })
      expect(button('scan').textContent?.trim()).toBe('Сканувати камерою')
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part('error').textContent).toBe('Scan or type a code.')

      await app!.update({ name: 'code', defaultValue: 'ABC-1', disabled: true })
      form().reset()
      await settle()
      expect(submitted()).toBeNull()

      await app!.update({ name: 'code', defaultValue: 'ABC-1', readOnly: true })
      await settle()
      expect(submitted()).toBe('ABC-1')
      expect(input().readOnly).toBe(true)
    })

    it.runIf(controlled)('respects controlled value ownership', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'code', value: 'INIT-1', onValueChange })
      input().value = 'NEXT-2'
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(onValueChange).toHaveBeenCalledWith('NEXT-2')
      expect(submitted()).toBe('INIT-1')

      await app!.update({ name: 'code', value: 'NEXT-2', onValueChange })
      await settle()
      expect(submitted()).toBe('NEXT-2')
    })
  })
}
