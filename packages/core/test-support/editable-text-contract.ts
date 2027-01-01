import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EditableTextOptions, EditableTextSaveResult } from '../src/editable-text.js'
import { deferred } from '../src/__tests__/support/deferred.js'

interface MountedEditableText {
  container: HTMLElement
  update: (props: Partial<EditableTextOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}
export type MountEditableText = (props: EditableTextOptions, parent?: HTMLElement) => Promise<MountedEditableText>

/** The same behavior of EditableText in all seven adapters. Web Components have no controlled mode. */
export function editableTextContract(adapter: string, mount: MountEditableText, { controlled = true } = {}) {
  describe(`${adapter} EditableText`, () => {
    let view: MountedEditableText | undefined
    afterEach(async () => {
      if (view) await view.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    const one = <E extends HTMLElement = HTMLElement>(selector: string): E => {
      const element = document.querySelector<E>(selector)
      if (!element) throw new Error(`There is no ${selector}`)
      return element
    }
    const none = (selector: string) => document.querySelector(selector) === null
    const display = () => one<HTMLButtonElement>('.editable-text-display')
    const input = () => one<HTMLInputElement>('.editable-text-input')
    const flush = async () => {
      if (!view) throw new Error('Nothing is mounted')
      await view.flush()
      await view.flush()
    }
    const setup = async (props: EditableTextOptions = {}, parent?: HTMLElement) => {
      const outside = document.createElement('button')
      outside.id = 'outside'
      document.body.append(outside)
      view = await mount({ label: 'Course name', defaultValue: 'Algebra', ...props }, parent)
      await flush()
      return view
    }
    const click = async (element: HTMLElement) => { element.click(); await flush() }
    const key = async (name: string, init: KeyboardEventInit = {}, target: Element | null = document.activeElement) => {
      if (!target) throw new Error('Nothing has the focus')
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, composed: true, ...init })
      target.dispatchEvent(event)
      await flush()
      return event
    }
    const type = async (text: string) => {
      input().value = text
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await flush()
    }
    const edit = async (text: string) => { await click(display()); await type(text) }
    const leave = async () => { one('#outside').focus(); await flush() }

    it('shows the text as a button and opens an input with the whole text selected', async () => {
      const onEditingChange = vi.fn()
      await setup({ onEditingChange, description: 'Students see it.' })
      expect([display().textContent, display().getAttribute('aria-label')]).toEqual(['Algebra', 'Algebra, edit Course name'])
      await click(display())
      expect(document.activeElement).toBe(input())
      expect([input().value, input().selectionStart, input().selectionEnd]).toEqual(['Algebra', 0, 7])
      expect(input().getAttribute('aria-label')).toBe('Course name')
      expect(one(`#${input().getAttribute('aria-describedby')}`).textContent).toBe('Students see it.')
      expect(onEditingChange.mock.calls).toEqual([[true]])
    })

    it('saves with Enter, sends no form, and returns the focus', async () => {
      const form = document.createElement('form')
      document.body.append(form)
      const onSave = vi.fn()
      const onValueChange = vi.fn()
      const onEditingChange = vi.fn()
      await setup({ name: 'course', onSave, onValueChange, onEditingChange }, form)
      await edit('  Geometry ')
      expect(new FormData(form).get('course')).toBe('Algebra')
      expect((await key('Enter')).defaultPrevented).toBe(true)
      expect(onSave.mock.calls).toEqual([['Geometry']])
      expect(onValueChange.mock.calls).toEqual([['Geometry']])
      expect(onEditingChange.mock.calls).toEqual([[true], [false]])
      expect([display().textContent, document.activeElement]).toEqual(['Geometry', display()])
      expect(new FormData(form).get('course')).toBe('Geometry')
      expect(one('.editable-text-status').textContent).toBe('Saved')
      // The same press, still held down.
      expect((await key('Enter', { repeat: true })).defaultPrevented).toBe(true)
    })

    it('drops the typed text with Escape and keeps the key from a dialog around it', async () => {
      const onSave = vi.fn()
      const outer = vi.fn()
      const parent = document.createElement('div')
      parent.addEventListener('keydown', outer)
      document.body.append(parent)
      await setup({ onSave }, parent)
      await edit('Geometry')
      expect((await key('Escape')).defaultPrevented).toBe(true)
      expect(outer).not.toHaveBeenCalled()
      expect([display().textContent, document.activeElement]).toEqual(['Algebra', display()])
      expect(onSave).not.toHaveBeenCalled()
      // Nothing is open now, so the dialog gets the next one.
      expect((await key('Escape')).defaultPrevented).toBe(false)
      expect(outer).toHaveBeenCalledOnce()
    })

    it('saves when the focus leaves, and leaves the focus where it went', async () => {
      const onSave = vi.fn()
      await setup({ onSave })
      await edit('Geometry')
      await leave()
      expect(onSave.mock.calls).toEqual([['Geometry']])
      expect([display().textContent, document.activeElement]).toEqual(['Geometry', one('#outside')])
      await click(display())
      await leave()
      expect(none('.editable-text-input')).toBe(true)
      expect(onSave).toHaveBeenCalledOnce()
    })

    it('can drop the text when the focus leaves', async () => {
      const onSave = vi.fn()
      await setup({ onSave, blurBehavior: 'cancel' })
      await edit('Geometry')
      await leave()
      expect(display().textContent).toBe('Algebra')
      expect(onSave).not.toHaveBeenCalled()
    })

    it('has buttons for touch that do not count as leaving the field', async () => {
      const onSave = vi.fn()
      await setup({ onSave })
      await edit('Geometry')
      const cancel = one('.editable-text-cancel')
      const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
      cancel.dispatchEvent(press)
      expect(press.defaultPrevented).toBe(true)
      cancel.focus()
      await flush()
      expect(onSave).not.toHaveBeenCalled()
      await click(cancel)
      expect([display().textContent, document.activeElement]).toEqual(['Algebra', display()])
      await edit('Geometry')
      await click(one('.editable-text-save'))
      expect(onSave.mock.calls).toEqual([['Geometry']])
      expect(document.activeElement).toBe(display())
    })

    it('leaves the keys of an input method alone', async () => {
      const onSave = vi.fn()
      await setup({ onSave })
      await edit('かな')
      for (const name of ['Enter', 'Escape']) {
        for (const init of [{ isComposing: true }, { keyCode: 229 }]) {
          expect((await key(name, init)).defaultPrevented).toBe(false)
          expect(input().value).toBe('かな')
        }
      }
      expect(onSave).not.toHaveBeenCalled()
      await key('Enter')
      expect(onSave.mock.calls).toEqual([['かな']])
    })

    it('stays open and busy while a save is running', async () => {
      const answer = deferred<EditableTextSaveResult>()
      const onSave = vi.fn(() => answer.promise)
      const onValueChange = vi.fn()
      await setup({ onSave, onValueChange })
      await edit('Geometry')
      await key('Enter')
      expect([input().value, input().readOnly, document.activeElement]).toEqual(['Geometry', true, input()])
      expect(one('.editable-text-save').getAttribute('aria-busy')).toBe('true')
      expect(one('.editable-text-status').textContent).toBe('Saving…')
      await key('Enter')
      expect((await key('Escape')).defaultPrevented).toBe(true)
      await click(one('.editable-text-cancel'))
      expect(input().value).toBe('Geometry')
      expect(onSave).toHaveBeenCalledOnce()
      expect(onValueChange).not.toHaveBeenCalled()
      await answer.resolve(undefined)
      await flush()
      expect(onValueChange.mock.calls).toEqual([['Geometry']])
      expect([display().textContent, document.activeElement]).toEqual(['Geometry', display()])
      expect(one('.editable-text-status').textContent).toBe('Saved')
    })

    it('keeps the typed text when a save fails, also after the focus left', async () => {
      const answer = deferred<EditableTextSaveResult>()
      const onSave = vi.fn<NonNullable<EditableTextOptions['onSave']>>(() => answer.promise)
      await setup({ onSave })
      await edit('Geometry')
      await leave()
      await answer.reject()
      await flush()
      expect([input().value, input().readOnly, input().getAttribute('aria-invalid')]).toEqual(['Geometry', false, 'true'])
      expect(document.activeElement).toBe(one('#outside'))
      expect(one('[role="alert"]').textContent).toBe('Not saved. Try again.')
      expect(input().getAttribute('aria-describedby')).toBe(one('[role="alert"]').id)
      input().focus()
      await leave()
      expect([input().value, onSave.mock.calls.length]).toEqual(['Geometry', 1])

      onSave.mockImplementation(() => undefined)
      input().focus()
      await key('Enter')
      expect(onSave).toHaveBeenCalledTimes(2)
      expect(display().textContent).toBe('Geometry')
      expect(none('[role="alert"]')).toBe(true)
    })

    it('shows why a text was refused until it is changed', async () => {
      const onValueChange = vi.fn()
      await setup({ onSave: value => value === 'Physics' ? { error: 'This name is taken.' } : undefined, onValueChange })
      await edit('Physics')
      await key('Enter')
      expect([input().value, one('[role="alert"]').textContent, document.activeElement]).toEqual(['Physics', 'This name is taken.', input()])
      await type('Physics 2')
      expect(none('[role="alert"]')).toBe(true)
      await key('Enter')
      expect(onValueChange.mock.calls).toEqual([['Physics 2']])
    })

    it('saves an empty text and shows the placeholder instead', async () => {
      const onSave = vi.fn()
      await setup({ onSave, placeholder: 'Add a name' })
      await edit('   ')
      await key('Enter')
      expect(onSave.mock.calls).toEqual([['']])
      expect([display().textContent, display().getAttribute('aria-label')]).toEqual(['Add a name', 'Add a name, edit Course name'])
      await click(display())
      expect([input().value, input().placeholder]).toEqual(['', 'Add a name'])
    })

    it('refuses an empty required text, in the input and in the form', async () => {
      const form = document.createElement('form')
      document.body.append(form)
      const onSave = vi.fn()
      await setup({ onSave, required: true, name: 'course', defaultValue: '' }, form)
      expect(form.checkValidity()).toBe(false)
      await flush()
      expect(one('[role="alert"]').textContent).toBe('Enter a text.')
      await click(display())
      await key('Enter')
      expect(document.activeElement).toBe(input())
      expect(one('[role="alert"]').textContent).toBe('Enter a text.')
      expect(onSave).not.toHaveBeenCalled()
      await type('Geometry')
      await key('Enter')
      expect(form.checkValidity()).toBe(true)
      expect(none('[role="alert"]')).toBe(true)
    })

    it('has no input while it is disabled or read-only, and keeps what was typed before', async () => {
      const mounted = await setup({ disabled: true })
      expect(display().disabled).toBe(true)
      await mounted.update({ disabled: false })
      await edit('Geometry')
      await mounted.update({ readOnly: true })
      expect([none('.editable-text-input'), none('button.editable-text-display'), one('.editable-text-value').textContent]).toEqual([true, true, 'Algebra'])
      await mounted.update({ readOnly: false })
      expect(input().value).toBe('Geometry')
    })

    it('returns to the first text when the form is reset', async () => {
      const form = document.createElement('form')
      document.body.append(form)
      await setup({ name: 'course' }, form)
      await edit('Geometry')
      await key('Enter')
      await edit('Physics')
      vi.useFakeTimers()
      form.reset()
      vi.runAllTimers()
      vi.useRealTimers()
      await flush()
      expect(display().textContent).toBe('Algebra')
      expect(new FormData(form).get('course')).toBe('Algebra')
    })

    if (controlled) {
      it('shows the value of its owner, and keeps the typed text when the owner changes it', async () => {
        const onValueChange = vi.fn()
        const mounted = await setup({ value: 'Algebra', onValueChange })
        await edit('Geometry')
        await mounted.update({ value: 'Algebra 2' })
        expect(input().value).toBe('Geometry')
        await key('Enter')
        expect(onValueChange.mock.calls).toEqual([['Geometry']])
        expect(display().textContent).toBe('Algebra 2')
        await mounted.update({ value: 'Geometry' })
        expect(display().textContent).toBe('Geometry')
      })

      it('opens and closes only when its owner says so', async () => {
        const onEditingChange = vi.fn()
        const mounted = await setup({ editing: false, onEditingChange })
        await click(display())
        expect([none('.editable-text-input'), onEditingChange.mock.calls]).toEqual([true, [[true]]])
        await mounted.update({ editing: true })
        expect(document.activeElement).toBe(input())
        await key('Escape')
        expect(onEditingChange.mock.calls).toEqual([[true], [false]])
        await mounted.update({ editing: false })
        expect(document.activeElement).toBe(display())
      })
    }
  })
}
