import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CodeFieldOptions } from '../src/code-field.js'

export interface CodeFieldContractProps extends Omit<CodeFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
}

export interface CodeFieldHarness {
  update(props: CodeFieldContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Shared behavior contract for CodeField across all seven adapters. */
export function codeFieldContract(
  adapter: string,
  mount: (host: HTMLElement, props: CodeFieldContractProps) => CodeFieldHarness | Promise<CodeFieldHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} CodeField`, () => {
    let host: HTMLElement
    let app: CodeFieldHarness | undefined

    const start = async (props: CodeFieldContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }

    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }

    const form = () => host.querySelector('form')!
    const textarea = () => host.querySelector<HTMLTextAreaElement>('.code-field-textarea')!
    const lines = () => [...host.querySelectorAll<HTMLElement>('.code-field-line')]
    const diagButtons = () => [...host.querySelectorAll<HTMLButtonElement>('.code-field-diagnostic-button')]
    const submitted = () => new FormData(form()).get('source')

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

    it('renders synced line numbers, marks diagnostic lines, jumps caret on click and F8, and submits code', async () => {
      await start({
        name: 'source',
        label: 'JSON config',
        language: 'json',
        rows: 4,
        defaultValue: '{\n  "назва": "Курс",\n  "bad": \n}',
        diagnostics: [
          { line: 3, column: 10, message: 'Expected value', severity: 'error' },
          { line: 2, column: 3, message: 'Check spelling', severity: 'warning' },
        ],
      })

      expect(textarea().labels?.[0]?.textContent?.trim()).toBe('JSON config')
      expect(textarea().getAttribute('dir')).toBe('ltr')
      expect(textarea().getAttribute('spellcheck')).toBe('false')
      expect(lines().length).toBe(4)
      expect(lines()[2]!.dataset.severity).toBe('error')
      expect(lines()[1]!.dataset.severity).toBe('warning')
      expect(diagButtons().length).toBe(2)
      expect(submitted()).toContain('"назва": "Курс"')

      // Clicking a diagnostic focuses textarea and moves caret to line 3, col 10
      diagButtons()[0]!.click()
      await settle()
      expect(document.activeElement).toBe(textarea())
      expect(host.querySelector('.code-field-cursor')?.textContent).toContain('Ln 3, Col 10')

      // F8 cycles to next diagnostic
      textarea().dispatchEvent(new KeyboardEvent('keydown', { key: 'F8', bubbles: true, cancelable: true }))
      await settle()
      expect(host.querySelector('.code-field-cursor')?.textContent).toContain('Ln 3, Col 10')
      textarea().dispatchEvent(new KeyboardEvent('keydown', { key: 'F8', bubbles: true, cancelable: true }))
      await settle()
      expect(host.querySelector('.code-field-cursor')?.textContent).toContain('Ln 2, Col 3')
    })

    it('keeps Tab free by default, indents when indentWithTab is enabled, and releases Tab on Escape', async () => {
      await start({ name: 'source', label: 'Script', defaultValue: 'abc', indentWithTab: true, tabSize: 2 })

      textarea().focus()
      textarea().setSelectionRange(0, 0)
      const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      textarea().dispatchEvent(tabEvent)
      await settle()
      expect(tabEvent.defaultPrevented).toBe(true)
      expect(textarea().value).toBe('  abc')

      // Escape releases Tab capture
      textarea().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      await settle()
      const nextTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      textarea().dispatchEvent(nextTab)
      expect(nextTab.defaultPrevented).toBe(false)

      // Form reset restores original code
      form().reset()
      await settle()
      expect(textarea().value).toBe('abc')
    })

    if (controlled) {
      it('keeps controlled value when owner rejects edits', async () => {
        const requested: string[] = []
        await start({ name: 'source', label: 'Controlled', value: 'const x = 1', onValueChange: v => requested.push(v) })

        textarea().value = 'const x = 2'
        textarea().dispatchEvent(new Event('input', { bubbles: true }))
        await settle()
        expect(requested).toEqual(['const x = 2'])
        expect(textarea().value).toBe('const x = 1')
      })
    }
  })
}
