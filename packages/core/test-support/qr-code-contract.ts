import { afterEach, describe, expect, it, vi } from 'vitest'
import type { QrCodeOptions } from '../src/qr-code.js'

export interface QrCodeTestView {
  container: HTMLElement
  update: (props: Partial<QrCodeOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export function qrCodeContract(adapter: string, mount: (props: QrCodeOptions) => Promise<QrCodeTestView>) {
  describe(`${adapter} QrCode runtime`, () => {
    let view: QrCodeTestView | undefined
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      vi.restoreAllMocks()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<QrCodeOptions> = {}) => {
      view = await mount({ value: 'https://umstack.dev/courses/algebra', label: 'Course invite QR', ...props })
      await view.flush()
    }

    it('renders a crisp SVG QR code with accessible label, caption, and error correction levels', async () => {
      await setup({ caption: 'Scan to enroll', level: 'L', size: 160 })
      const root = view!.container.querySelector<HTMLElement>('.qr-code')!
      const svg = root.querySelector<SVGSVGElement>('svg.qr-code-svg')!
      expect(root.dataset.status).toBe('ready')
      expect(svg.getAttribute('role')).toBe('img')
      expect(svg.getAttribute('aria-label')).toBe('Course invite QR')
      expect(svg.getAttribute('width')).toBe('160')
      expect(svg.querySelector('path.qr-code-modules')?.getAttribute('d')).toContain('M4 4h7')
      expect(root.querySelector('.qr-code-caption')?.textContent).toBe('Scan to enroll')

      const lowVersion = Number(root.dataset.version)
      await view!.update({ value: 'Запрошення на курс Алгебра та геометрія 2026 — група МА-11', level: 'H' })
      expect(Number(root.dataset.version)).toBeGreaterThan(lowVersion)
    })

    it('shows accessible error messages for empty and too-long payloads', async () => {
      await setup({ value: '', labels: { empty: 'Порожній QR-код.' } })
      const root = view!.container.querySelector<HTMLElement>('.qr-code')!
      expect(root.dataset.status).toBe('empty')
      expect(root.querySelector('svg.qr-code-svg')).toBeNull()
      expect(root.querySelector('.qr-code-message')?.textContent).toBe('Порожній QR-код.')

      await view!.update({ value: 'x'.repeat(3000), level: 'H' })
      expect(root.dataset.status).toBe('too-long')
      expect(root.querySelector('.qr-code-message')?.textContent).toContain('too long')
    })

    it('supports optional SVG download callback and status announcement', async () => {
      const onDownload = vi.fn()
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:qr')
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
      await setup({ showDownload: true, onDownload, labels: { download: 'Завантажити SVG', downloaded: 'Збережено.' } })
      const btn = view!.container.querySelector<HTMLButtonElement>('.qr-code-download')!
      expect(btn.textContent).toBe('Завантажити SVG')
      btn.click()
      await view!.flush()
      expect(onDownload).toHaveBeenCalledTimes(1)
      expect(onDownload.mock.calls[0]![0]).toContain('<svg xmlns="http://www.w3.org/2000/svg"')
      expect(view!.container.querySelector('.qr-code-status')?.textContent).toBe('Збережено.')

      await view!.destroy()
      view = undefined
      btn.click()
      expect(onDownload).toHaveBeenCalledTimes(1)
    })

    it('updates the picture in place when the value, name, caption, or size changes', async () => {
      await setup({ caption: 'Scan to enroll' })
      const root = view!.container.querySelector<HTMLElement>('.qr-code')!
      const svg = root.querySelector('svg.qr-code-svg')!
      const before = svg.querySelector('.qr-code-modules')!.getAttribute('d')
      expect(root.style.getPropertyValue('--qr-code-size')).toBe('192px')
      await view!.update({ value: 'https://umstack.dev/courses/geometry', label: 'QR-код курсу', caption: 'Скануйте', size: 240 })
      expect(root.querySelector('svg.qr-code-svg')).toBe(svg)
      expect(svg.querySelector('.qr-code-modules')!.getAttribute('d')).not.toBe(before)
      expect(svg.getAttribute('aria-label')).toBe('QR-код курсу')
      expect(root.querySelector('.qr-code-caption')?.textContent).toBe('Скануйте')
      expect(root.style.getPropertyValue('--qr-code-size')).toBe('240px')
    })
  })
}
