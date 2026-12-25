import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DiffViewerOptions } from '../src/diff-viewer.js'

export interface DiffViewerTestView {
  container: HTMLElement
  update: (props: Partial<DiffViewerOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const lines = (count: number, name = 'Line') => Array.from({ length: count }, (_, index) => `${name} ${index + 1}`)
const oldText = ['Заява подається до деканату.', ...lines(12), 'Old ending'].join('\n')
const newText = ['Заява подається до приймальні.', ...lines(12), 'New ending', 'Extra'].join('\n')

/** Run the same user-visible contract against each adapter's actual renderer. Render one DiffViewer. */
export function diffViewerContract(adapter: string, mount: (props: DiffViewerOptions) => Promise<DiffViewerTestView>) {
  describe(`${adapter} DiffViewer runtime`, () => {
    let view: DiffViewerTestView
    // A frozen clock lets every comparison finish in its first slice, however busy the computer is.
    beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }) })
    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
      vi.useRealTimers()
    })
    const setup = async (props: Partial<DiffViewerOptions> = {}) => {
      view = await mount({ oldText, newText, label: 'Rules', ...props })
      await view.flush()
    }
    const all = (selector: string) => [...view.container.querySelectorAll<HTMLElement>(selector)]
    const get = (name: string) => view.container.querySelector<HTMLElement>(`.diff-viewer-${name}`)!
    const table = () => view.container.querySelector('table')!
    const pressed = () => all('.diff-viewer-view').map(button => button.getAttribute('aria-pressed'))
    const click = async (node: HTMLElement) => { node.focus(); node.click(); await view.flush() }

    it('shows a named side by side table that marks changed words without color', async () => {
      await setup()
      expect(view.container.querySelector('section.diff-viewer')!.getAttribute('aria-label')).toBe('Rules')
      expect(table().getAttribute('aria-label')).toBe('Rules')
      expect([...table().tHead!.rows[0]!.cells].map(cell => cell.textContent)).toEqual(['Line, Before', '−Before', 'Line, After', '+After'])
      const cells = [...table().tBodies[0]!.rows[0]!.cells]
      expect(cells.map(cell => cell.textContent)).toEqual([
        '1', '−Removed line: Заява подається до  removed: деканату end of removed text .',
        '1', '+Added line: Заява подається до  added: приймальні end of added text .',
      ])
      expect(cells[1]!.querySelector('del')).not.toBeNull()
      expect(cells[3]!.querySelector('ins')).not.toBeNull()
      expect(get('summary').textContent).toBe('2 changes: 2 lines removed, 3 lines added')
      expect(get('status').textContent).toBe('')
    })

    it('folds unchanged lines and keeps focus on the button that opens them', async () => {
      await setup()
      expect(table().textContent).not.toContain('Line 5')
      expect(get('fold').textContent).toBe('Show 6 unchanged lines')
      await click(get('fold'))
      expect(table().textContent).toContain('Line 5')
      expect(document.activeElement).toBe(get('fold'))
      expect([get('fold').textContent, get('fold').getAttribute('aria-expanded')]).toEqual(['Hide 6 unchanged lines', 'true'])
      await click(get('fold'))
      expect(table().textContent).not.toContain('Line 5')
    })

    it('goes to the next and previous change, keeps focus, and reads the change', async () => {
      await setup()
      const next = view.container.querySelector<HTMLElement>('.diff-viewer-next')!
      expect(next.getAttribute('aria-label')).toBe('Next change')
      await click(next)
      expect(get('summary').textContent).toBe('Change 1 of 2')
      await click(next)
      expect(get('status').textContent).toBe('Change 2 of 2. Removed line: Old ending. Added line: New ending Extra. ')
      expect(all('tr[data-current]')).toHaveLength(2)
      expect(all('tr[aria-current]')).toHaveLength(1)
      expect(document.activeElement).toBe(next)
      await click(next)
      expect(get('summary').textContent).toBe('Change 1 of 2')
      await click(get('previous'))
      expect(get('summary').textContent).toBe('Change 2 of 2')
    })

    it('switches the view itself, or asks a parent that owns it', async () => {
      const changed = vi.fn()
      await setup({ defaultView: 'unified', onViewChange: changed })
      expect(pressed()).toEqual(['false', 'true'])
      expect([...table().tBodies[0]!.rows].slice(0, 2).map(row => [...row.cells].slice(0, 2).map(cell => cell.textContent))).toEqual([['1', ''], ['', '1']])
      await click(all('.diff-viewer-view')[0]!)
      expect(pressed()).toEqual(['true', 'false'])
      expect(changed).toHaveBeenCalledExactlyOnceWith('split')

      await view.update({ view: 'split' })
      await click(all('.diff-viewer-view')[1]!)
      expect(changed).toHaveBeenLastCalledWith('unified')
      expect(pressed()).toEqual(['true', 'false'])
      await view.update({ view: 'unified' })
      expect(pressed()).toEqual(['false', 'true'])
    })

    it('follows new texts, reports the result, and announces it after a pause', async () => {
      const compared = vi.fn()
      await setup({ onCompare: compared })
      expect(compared).toHaveBeenCalledExactlyOnceWith({ status: 'compared', changes: 2, removed: 2, added: 3 })
      await view.update({ newText: oldText })
      expect(get('summary').textContent).toBe('The texts are the same.')
      expect(get('next').hidden).toBe(true)
      expect(compared).toHaveBeenCalledTimes(2)
      expect(get('status').textContent).toBe('')
      vi.advanceTimersByTime(1_000)
      expect(get('status').textContent).toBe('The texts are the same.')
    })

    it('explains the limit instead of comparing texts above it', async () => {
      const compared = vi.fn()
      await setup({ maxLength: 20, onCompare: compared })
      expect(view.container.querySelector('table')).toBeNull()
      expect(get('message').textContent).toBe('These texts are too long to compare here. The limit is 20 characters for each text.')
      expect(compared).toHaveBeenCalledExactlyOnceWith({ status: 'too-long', limit: 20 })
      await view.update({ maxLength: undefined })
      expect(table().rows.length).toBeGreaterThan(5)
    })

    it('uses translated labels and hides the view switch', async () => {
      await setup({
        hideViewSwitch: true,
        labels: { before: 'Було', after: 'Стало', removedLine: 'Вилучено:', showUnchanged: count => `Показати незмінені рядки: ${count}` },
      })
      expect(get('views').hidden).toBe(true)
      expect(get('fold').textContent).toBe('Показати незмінені рядки: 6')
      expect(table().tHead!.textContent).toContain('−Було')
      await view.update({ context: 0, labels: { showUnchanged: count => `Show ${count}` } })
      expect(get('fold').textContent).toBe('Show 12')
    })

    it('separates the language of the texts from the language of the labels', async () => {
      view = await mount({ oldText, newText, textLang: 'uk' })
      await view.flush()
      const cell = table().querySelector<HTMLElement>('td[data-side="old"]')!
      expect(cell.lang).toBe('uk')
      await click(get('next'))
      expect([...get('status').querySelectorAll('span')].map(node => node.lang)).toEqual(['uk', 'uk'])
    })

    it('shows markup in a text as text', async () => {
      await setup({ oldText: '', newText: '<img src=x onerror=alert(1)>' })
      expect(view.container.querySelector('img')).toBeNull()
      expect(table().textContent).toContain('<img src=x onerror=alert(1)>')
    })
  })
}
