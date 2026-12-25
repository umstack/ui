import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ExpandableTextOptions } from '../src/expandable-text.js'

export interface ExpandableTextTestView {
  container: HTMLElement
  update: (props: Partial<ExpandableTextOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const longUkrainianText =
  'Київський університет оновлює навчальні програми на новий семестр. Студенти можуть обрати додаткові курси з алгебри, аналізу даних, веб-доступності та системного дизайну. Детальний розклад публікується за два тижні до початку занять.'

export function expandableTextContract(adapter: string, mount: (props: ExpandableTextOptions) => Promise<ExpandableTextTestView>) {
  describe(`${adapter} ExpandableText runtime`, () => {
    let view: ExpandableTextTestView

    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<ExpandableTextOptions> = {}) => {
      view = await mount({ text: longUkrainianText, maxChars: 90, label: 'Course announcement', ...props })
      await view.flush()
    }

    it('truncates long text, toggles expanded state with aria-expanded/aria-controls, and keeps focus', async () => {
      await setup()
      const content = view.container.querySelector<HTMLElement>('.expandable-text-content')!
      const toggle = view.container.querySelector<HTMLButtonElement>('.expandable-text-toggle')!

      expect(toggle.hidden).toBe(false)
      expect(toggle.getAttribute('aria-expanded')).toBe('false')
      expect(toggle.getAttribute('aria-controls')).toBe(content.id)
      expect(toggle.getAttribute('aria-label')).toBe('Show more: Course announcement')
      // The rest is in the page for search engines and find-in-page, but hidden from readers and the keyboard.
      const [start, ellipsis, rest] = content.children
      expect(start!.textContent!.length).toBeLessThanOrEqual(90)
      expect(ellipsis!.textContent).toBe('…')
      expect(rest!.hasAttribute('hidden')).toBe(true)
      expect(start!.textContent! + rest!.textContent!).toBe(longUkrainianText)

      toggle.focus()
      toggle.click()
      await view.flush()
      expect(toggle.getAttribute('aria-expanded')).toBe('true')
      expect(toggle.textContent).toBe('Show less')
      expect(content.textContent).toBe(longUkrainianText)
      expect(document.activeElement).toBe(toggle)
    })

    it('supports controlled expanded state, hides button for short text, and renders HTML literally', async () => {
      const onExpandedChange = vi.fn()
      await setup({ expanded: false, onExpandedChange })
      const toggle = view.container.querySelector<HTMLButtonElement>('.expandable-text-toggle')!
      toggle.click()
      await view.flush()
      expect(onExpandedChange).toHaveBeenCalledWith(true)
      expect(toggle.getAttribute('aria-expanded')).toBe('false')

      await view.update({ expanded: true })
      expect(toggle.getAttribute('aria-expanded')).toBe('true')

      // Short text hides the toggle button
      await view.update({ text: '<script>alert(1)</script> Short', maxChars: 120, expanded: false })
      expect(view.container.querySelector('script')).toBeNull()
      expect(toggle.hidden).toBe(true)
    })
  })
}
