import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MarkdownEditorMode, MarkdownEditorOptions } from '../src/markdown-editor.js'

export interface MarkdownEditorContractProps extends Omit<MarkdownEditorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
  onModeChange?: (mode: MarkdownEditorMode) => void
}

export interface MarkdownEditorHarness {
  update(props: MarkdownEditorContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Shared behavior contract for MarkdownEditor across all seven adapters. */
export function markdownEditorContract(
  adapter: string,
  mount: (host: HTMLElement, props: MarkdownEditorContractProps) => MarkdownEditorHarness | Promise<MarkdownEditorHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} MarkdownEditor`, () => {
    let host: HTMLElement
    let app: MarkdownEditorHarness | undefined

    const start = async (props: MarkdownEditorContractProps) => {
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
    const textarea = () => host.querySelector<HTMLTextAreaElement>('.markdown-editor-textarea')!
    const preview = () => host.querySelector<HTMLElement>('.markdown-editor-preview-content')!
    const modeBtn = (mode: MarkdownEditorMode) => host.querySelector<HTMLButtonElement>(`[data-markdown-mode="${mode}"]`)!
    const toolBtn = (action: string) => host.querySelector<HTMLButtonElement>(`[data-markdown-action="${action}"]`)!
    const submitted = () => new FormData(form()).get('content')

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

    it('renders native textarea and live XSS-safe preview, and submits raw Markdown', async () => {
      await start({
        name: 'content',
        label: 'Syllabus',
        defaultValue: '# Курс\n\n<script>alert(1)</script> [документація](https://umstack.dev) та [bad](javascript:alert(2))',
      })

      expect(textarea().labels?.[0]?.textContent?.trim()).toBe('Syllabus')
      expect(submitted()).toContain('# Курс')
      expect(preview().innerHTML).toContain('<h1>Курс</h1>')
      expect(preview().innerHTML).not.toContain('<script>')
      expect(preview().innerHTML).not.toContain('javascript:')
      expect(preview().innerHTML).toContain('href="https://umstack.dev"')
    })

    it('switches write/preview/split modes, applies toolbar formatting and shortcuts, and resets with form', async () => {
      const modes: MarkdownEditorMode[] = []
      await start({
        name: 'content',
        label: 'Notes',
        defaultValue: 'Привіт',
        onModeChange: m => modes.push(m),
      })

      // Apply bold via toolbar button
      textarea().focus()
      textarea().setSelectionRange(0, 6)
      toolBtn('bold').click()
      await settle()
      expect(textarea().value).toBe('**Привіт**')
      expect(preview().innerHTML).toContain('<strong>Привіт</strong>')

      // Switch to preview mode -> write pane hidden, tools disabled
      modeBtn('preview').click()
      await settle()
      expect(modes).toEqual(['preview'])
      expect(host.querySelector<HTMLElement>('.markdown-editor-write-pane')!.hidden).toBe(true)
      expect(toolBtn('bold').disabled).toBe(true)

      // Back to write mode and reset form
      modeBtn('write').click()
      await settle()
      expect(host.querySelector<HTMLElement>('.markdown-editor-preview-pane')!.hidden).toBe(true)

      form().reset()
      await settle()
      expect(textarea().value).toBe('Привіт')
      expect(submitted()).toBe('Привіт')
    })

    it('respects IME composition and RTL toolbar navigation', async () => {
      host.dir = 'rtl'
      const changes: string[] = []
      await start({ name: 'content', label: 'RTL MD', onValueChange: v => changes.push(v) })

      textarea().dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
      textarea().value = 'Київ'
      textarea().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(changes).toEqual([])

      textarea().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
      await settle()
      expect(changes).toEqual(['Київ'])

      const bold = toolBtn('bold')
      const italic = toolBtn('italic')
      bold.focus()
      bold.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
      await settle()
      expect(document.activeElement).toBe(italic)
    })

    it('shows half-typed Markdown without hanging, and never holds the Tab key', async () => {
      await start({ name: 'content', label: 'Notes', defaultMode: 'split', defaultValue: '' })
      for (const text of ['# ', '```c++\nint a;', '**', '[a](', '- [ ] Здати *роботу*']) {
        textarea().value = text
        textarea().dispatchEvent(new Event('input', { bubbles: true }))
        await settle()
      }
      const task = preview().querySelector<HTMLInputElement>('li input[type="checkbox"]')!
      expect(task.checked).toBe(false)
      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      textarea().dispatchEvent(tab)
      expect(tab.defaultPrevented).toBe(false)
    })

    it('opens the text again when a hidden required field stops the submit', async () => {
      await start({ name: 'content', label: 'Notes', required: true, defaultMode: 'preview' })
      expect(host.querySelector<HTMLElement>('.markdown-editor-write-pane')!.hidden).toBe(true)
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(host.querySelector<HTMLElement>('.markdown-editor-write-pane')!.hidden).toBe(false)
    })

    if (controlled) {
      it('keeps the caret when the owner accepts an edit later, also with Windows line ends', async () => {
        let requested = ''
        const props = { name: 'content', label: 'Notes', onValueChange: (value: string) => { requested = value } }
        await start({ ...props, value: 'один\r\nдва' })
        textarea().focus()
        textarea().value = 'одХин\nдва'
        textarea().setSelectionRange(3, 3)
        textarea().dispatchEvent(new Event('input', { bubbles: true }))
        await app!.update({ ...props, value: requested.replace('\n', '\r\n') })
        await settle()
        expect(textarea().value).toBe('одХин\nдва')
        expect(textarea().selectionStart).toBe(3)
      })

      it('preserves controlled value when owner does not update it', async () => {
        const requested: string[] = []
        await start({ name: 'content', label: 'Controlled', value: 'Locked', onValueChange: v => requested.push(v) })

        textarea().value = 'Changed'
        textarea().dispatchEvent(new Event('input', { bubbles: true }))
        await settle()
        expect(requested).toEqual(['Changed'])
        expect(textarea().value).toBe('Locked')
      })
    }
  })
}
