import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LogEntry, LogViewerOptions } from '../src/log-viewer.js'

export interface LogViewerTestView {
  container: HTMLElement
  update: (props: Partial<LogViewerOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const sampleEntries: LogEntry[] = [
  { id: '1', level: 'debug', timestamp: '10:00:01', source: 'auth', message: 'Token parsed' },
  { id: '2', level: 'info', timestamp: '10:00:02', source: 'api', message: 'Запит прийнято' },
  { id: '3', level: 'warn', timestamp: '10:00:03', source: 'db', message: 'Slow query detected', details: 'SELECT * FROM courses' },
  { id: '4', level: 'error', timestamp: '10:00:04', source: 'api', message: '<script>alert(1)</script> Failed to connect' },
]

export function logViewerContract(adapter: string, mount: (props: LogViewerOptions) => Promise<LogViewerTestView>) {
  describe(`${adapter} LogViewer runtime`, () => {
    let view: LogViewerTestView

    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<LogViewerOptions> = {}) => {
      view = await mount({ entries: sampleEntries, label: 'Server logs', ...props })
      await view.flush()
    }

    it('renders entries safely, filters by level and Ukrainian search, and toggles details', async () => {
      await setup()
      expect(view.container.querySelector('script')).toBeNull()
      expect(view.container.querySelectorAll('.log-viewer-row')).toHaveLength(4)
      expect(view.container.querySelector('.log-viewer-summary')!.textContent).toBe('4 of 4')

      // Toggle off debug level
      const debugBtn = view.container.querySelector<HTMLButtonElement>('.log-viewer-level-btn[data-level="debug"]')!
      expect(debugBtn.getAttribute('aria-pressed')).toBe('true')
      debugBtn.click()
      await view.flush()
      expect(debugBtn.getAttribute('aria-pressed')).toBe('false')
      expect(view.container.querySelectorAll('.log-viewer-row')).toHaveLength(3)

      // Search Ukrainian text and highlight match safely
      const search = view.container.querySelector<HTMLInputElement>('.log-viewer-search-input')!
      search.value = 'прийнято'
      search.dispatchEvent(new Event('input', { bubbles: true }))
      await view.flush()
      expect(view.container.querySelectorAll('.log-viewer-row')).toHaveLength(1)
      expect(view.container.querySelector('mark.log-viewer-mark')!.textContent).toBe('прийнято')

      // Clear search and expand details
      view.container.querySelector<HTMLButtonElement>('.log-viewer-clear')!.click()
      await view.flush()
      const detailsBtn = view.container.querySelector<HTMLButtonElement>('.log-viewer-details-toggle')!
      expect(detailsBtn.getAttribute('aria-expanded')).toBe('false')
      detailsBtn.click()
      await view.flush()
      expect(view.container.querySelector('.log-viewer-details')!.textContent).toBe('SELECT * FROM courses')
    })

    it('supports follow-end toggling, jump-to-latest on new entries, and controlled levels', async () => {
      const onFollowChange = vi.fn()
      const onLevelsChange = vi.fn()
      await setup({ onFollowChange, onLevelsChange, levels: ['error', 'warn'] })
      expect(view.container.querySelectorAll('.log-viewer-row')).toHaveLength(2)

      // Controlled levels: clicking info reports next levels without changing DOM until parent updates
      view.container.querySelector<HTMLButtonElement>('.log-viewer-level-btn[data-level="info"]')!.click()
      await view.flush()
      expect(onLevelsChange).toHaveBeenCalledWith(['info', 'warn', 'error'])
      expect(view.container.querySelectorAll('.log-viewer-row')).toHaveLength(2)

      // Pause follow-end, append new entry -> jump button appears
      const followBtn = view.container.querySelector<HTMLButtonElement>('.log-viewer-follow')!
      expect(followBtn.getAttribute('aria-pressed')).toBe('true')
      followBtn.click()
      await view.flush()
      expect(onFollowChange).toHaveBeenCalledWith(false)
      expect(followBtn.getAttribute('aria-pressed')).toBe('false')

      await view.update({
        entries: [...sampleEntries, { id: '5', level: 'error', message: 'Timeout' }],
      })
      const jumpBtn = view.container.querySelector<HTMLButtonElement>('.log-viewer-jump')!
      expect(jumpBtn.hidden).toBe(false)
      jumpBtn.click()
      await view.flush()
      expect(onFollowChange).toHaveBeenLastCalledWith(true)
      expect(jumpBtn.hidden).toBe(true)
    })
  })
}
