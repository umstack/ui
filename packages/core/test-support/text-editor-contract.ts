import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TextEditorOptions } from '../src/text-editor.js'

export interface TextEditorContractProps extends Omit<TextEditorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
}

export interface TextEditorHarness {
  update(props: TextEditorContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

function selectAll(surface: HTMLElement) {
  const range = document.createRange()
  range.selectNodeContents(surface)
  const selection = document.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)
}

function createPasteEvent(html: string, plain = ''): Event {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: {
      getData(type: string) {
        if (type === 'text/html') return html
        if (type === 'text/plain') return plain
        return ''
      },
    },
  })
  return event
}

/** Shared behavior contract for TextEditor across all seven adapters. */
export function textEditorContract(
  adapter: string,
  mount: (host: HTMLElement, props: TextEditorContractProps) => TextEditorHarness | Promise<TextEditorHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} TextEditor`, () => {
    let host: HTMLElement
    let app: TextEditorHarness | undefined

    const start = async (props: TextEditorContractProps) => {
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
    const surface = () => host.querySelector<HTMLElement>('.text-editor-surface')!
    const tool = (feature: string) => host.querySelector<HTMLButtonElement>(`[data-editor-feature="${feature}"]`)!
    const submitted = () => new FormData(form()).get('body')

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

    it('renders accessible toolbar and textbox, focuses surface from label, and submits sanitized HTML', async () => {
      await start({
        name: 'body',
        label: 'Announcement',
        description: 'Visible to enrolled students.',
        defaultValue: '<p>Hello <script>alert(1)</script><strong>world</strong></p>',
      })

      expect(surface().getAttribute('role')).toBe('textbox')
      expect(surface().getAttribute('aria-multiline')).toBe('true')
      expect(surface().innerHTML).toBe('<p>Hello <strong>world</strong></p>')
      expect(submitted()).toBe('<p>Hello <strong>world</strong></p>')

      const label = host.querySelector<HTMLElement>('.text-editor-label')!
      label.click()
      expect(document.activeElement).toBe(surface())

      const toolbar = host.querySelector<HTMLElement>('[role="toolbar"]')!
      expect(toolbar.getAttribute('aria-label')).toBe('Formatting options')
    })

    it('applies bold, lists, and validated inline links, and supports undo/redo', async () => {
      const changes: string[] = []
      await start({
        name: 'body',
        label: 'Notes',
        defaultValue: '<p>Lesson plan</p>',
        onValueChange: value => changes.push(value),
      })

      surface().focus()
      selectAll(surface())
      tool('bold').click()
      await settle()
      expect(surface().innerHTML).toContain('<strong>Lesson plan</strong>')
      expect(submitted()).toContain('<strong>Lesson plan</strong>')

      tool('bulletList').click()
      await settle()
      expect(surface().innerHTML).toContain('<ul><li>')

      // Open link dialog, reject javascript: URL, then apply safe https: URL
      tool('link').click()
      await settle()
      const urlInput = host.querySelector<HTMLInputElement>('.text-editor-link-url')!
      const textInput = host.querySelector<HTMLInputElement>('.text-editor-link-text')!
      const applyBtn = host.querySelector<HTMLButtonElement>('[data-editor-link-action="apply"]')!

      urlInput.value = 'javascript:alert(1)'
      urlInput.dispatchEvent(new Event('input', { bubbles: true }))
      applyBtn.click()
      await settle()
      expect(host.querySelector('.text-editor-link-error')?.textContent).toBeTruthy()
      expect(surface().innerHTML).not.toContain('javascript:')

      urlInput.value = 'https://umstack.dev'
      urlInput.dispatchEvent(new Event('input', { bubbles: true }))
      textInput.value = 'UMStack'
      textInput.dispatchEvent(new Event('input', { bubbles: true }))
      applyBtn.click()
      await settle()
      expect(surface().innerHTML).toContain('href="https://umstack.dev"')
      expect(surface().innerHTML).toContain('UMStack')

      // Undo reverts the link
      tool('undo').click()
      await settle()
      expect(surface().innerHTML).not.toContain('href="https://umstack.dev"')

      // Redo restores the link
      tool('redo').click()
      await settle()
      expect(surface().innerHTML).toContain('href="https://umstack.dev"')
      expect(changes.length).toBeGreaterThan(0)
    })

    it('sanitizes pasted HTML and strips XSS vectors while keeping safe markup', async () => {
      await start({ name: 'body', label: 'Paste test' })
      surface().focus()
      surface().dispatchEvent(createPasteEvent(
        '<div style="font-size:48px" onclick="steal()"><script>evil()</script><b>Новина</b> та <a href="javascript:alert(1)">посилання</a></div>',
      ))
      await settle()
      expect(surface().innerHTML).toBe('<p><strong>Новина</strong> та посилання</p>')
      expect(submitted()).toBe('<p><strong>Новина</strong> та посилання</p>')
    })

    it('handles Ukrainian IME composition events and Ukrainian-layout shortcuts without clobbering input', async () => {
      const changes: string[] = []
      await start({ name: 'body', label: 'Текст', onValueChange: v => changes.push(v) })

      surface().focus()
      surface().dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
      surface().innerHTML = '<p>Прив</p>'
      surface().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      // No premature commit while composing
      expect(changes).toEqual([])

      surface().innerHTML = '<p>Привіт, ґанок!</p>'
      surface().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
      await settle()
      expect(changes).toEqual(['<p>Привіт, ґанок!</p>'])

      // Ctrl+KeyB with Ukrainian key 'и' still triggers bold
      selectAll(surface())
      surface().dispatchEvent(new KeyboardEvent('keydown', { key: 'и', code: 'KeyB', ctrlKey: true, bubbles: true, cancelable: true }))
      await settle()
      expect(surface().innerHTML).toContain('<strong>Привіт, ґанок!</strong>')
    })

    it('supports RTL roving tabindex in toolbar, form reset, required error, and disabled/readOnly guards', async () => {
      host.dir = 'rtl'
      await start({ name: 'body', label: 'RTL Editor', defaultValue: '<p>Initial</p>', required: true })

      const boldBtn = tool('bold')
      const italicBtn = tool('italic')
      boldBtn.focus()
      boldBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
      await settle()
      expect(document.activeElement).toBe(italicBtn)

      // Modify then reset form
      surface().innerHTML = '<p>Changed</p>'
      surface().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(submitted()).toBe('<p>Changed</p>')

      form().reset()
      await settle()
      expect(submitted()).toBe('<p>Initial</p>')

      // Read-only blocks toolbar actions
      await app!.update({ name: 'body', label: 'RTL Editor', defaultValue: '<p>Initial</p>', readOnly: true })
      await settle()
      expect(tool('bold').disabled).toBe(true)
      expect(surface().getAttribute('aria-readonly')).toBe('true')
    })

    it('formats every selected paragraph on its own, and undoes it in one step', async () => {
      await start({ name: 'body', label: 'Notes', defaultValue: '<p>Перший</p><p>Другий</p>' })
      surface().focus()
      selectAll(surface())
      tool('bold').click()
      await settle()
      expect(submitted()).toBe('<p><strong>Перший</strong></p><p><strong>Другий</strong></p>')
      expect(tool('bold').getAttribute('aria-pressed')).toBe('true')
      tool('bulletList').click()
      await settle()
      expect(submitted()).toBe('<ul><li><strong>Перший</strong></li><li><strong>Другий</strong></li></ul>')
      tool('undo').click()
      await settle()
      tool('undo').click()
      await settle()
      expect(submitted()).toBe('<p>Перший</p><p>Другий</p>')
    })

    it('follows the letter that the layout types, and leaves AltGr characters alone', async () => {
      await start({ name: 'body', label: 'Notes', defaultValue: '<p>Text</p>' })
      surface().focus()
      selectAll(surface())
      const press = async (init: KeyboardEventInit) => {
        const event = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true })
        surface().dispatchEvent(event)
        await settle()
        return event.defaultPrevented
      }
      // Dvorak: Cut sits on the physical key B. QWERTZ: Redo sits on the physical key Z.
      expect(await press({ key: 'x', code: 'KeyB', ctrlKey: true })).toBe(false)
      expect(await press({ key: 'ł', code: 'KeyB', ctrlKey: true, altKey: true, modifierAltGraph: true })).toBe(false)
      expect(await press({ key: '™', code: 'Digit8', ctrlKey: true, altKey: true, shiftKey: true, modifierAltGraph: true })).toBe(false)
      expect(submitted()).toBe('<p>Text</p>')
      expect(await press({ key: 'b', code: 'KeyN', ctrlKey: true })).toBe(true)
      expect(submitted()).toBe('<p><strong>Text</strong></p>')
      expect(await press({ key: 'z', code: 'KeyY', ctrlKey: true })).toBe(true)
      expect(submitted()).toBe('<p>Text</p>')
      expect(await press({ key: 'y', code: 'KeyZ', ctrlKey: true })).toBe(true)
      expect(submitted()).toBe('<p><strong>Text</strong></p>')
    })

    it('stops a native submit while a required text is empty, and not because of an error message or a half-typed link', async () => {
      const props = { name: 'body', label: 'Notes', required: true, onValueChange: () => {} }
      await start(props)
      expect(form().checkValidity()).toBe(false)
      await settle()
      surface().innerHTML = '<p>Text</p>'
      surface().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      tool('link').click()
      await settle()
      const url = host.querySelector<HTMLInputElement>('.text-editor-link-url')!
      url.value = 'not an address:'
      expect(form().checkValidity()).toBe(true)
      host.querySelector<HTMLButtonElement>('[data-editor-link-action="apply"]')!.click()
      await settle()
      expect(url.getAttribute('aria-invalid')).toBe('true')
      expect(document.getElementById(url.getAttribute('aria-describedby')!)?.textContent).toBeTruthy()

      await app!.update({ ...props, errorMessage: 'Server refused it' })
      await settle()
      expect(host.querySelector('.text-editor-error')?.textContent).toBe('Server refused it')
      expect(form().checkValidity()).toBe(true)
    })

    it('keeps the toolbar reachable when there is nothing to undo', async () => {
      await start({ name: 'body', label: 'Notes', features: ['undo', 'redo'] })
      expect(tool('undo').disabled).toBe(false)
      expect(tool('undo').tabIndex).toBe(0)
      expect(tool('undo').getAttribute('aria-disabled')).toBe('true')
    })

    if (controlled) {
      it('keeps the caret when the owner accepts an edit later', async () => {
        let requested = ''
        const props = { name: 'body', label: 'Notes', onValueChange: (value: string) => { requested = value } }
        await start({ ...props, value: '<p>Прив</p>' })
        surface().focus()
        const text = surface().querySelector('p')!.firstChild as Text
        text.insertData(2, 'ю')
        document.getSelection()!.collapse(text, 3)
        surface().dispatchEvent(new Event('input', { bubbles: true }))
        await app!.update({ ...props, value: requested })
        await settle()
        expect(surface().innerHTML).toBe('<p>Прюив</p>')
        expect(document.getSelection()!.anchorOffset).toBe(3)
      })

      it('respects controlled value when the owner rejects edits', async () => {
        const requested: string[] = []
        await start({ name: 'body', label: 'Controlled', value: '<p>Fixed</p>', onValueChange: v => requested.push(v) })

        surface().innerHTML = '<p>Attempted</p>'
        surface().dispatchEvent(new Event('input', { bubbles: true }))
        await settle()
        expect(requested).toEqual(['<p>Attempted</p>'])
        expect(surface().innerHTML).toBe('<p>Fixed</p>')
        expect(submitted()).toBe('<p>Fixed</p>')
      })
    }
  })
}
