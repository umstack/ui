import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RichSelectOption, RichSelectOptions } from '../src/rich-select.js'
import { mockPopover } from './popover.js'

export interface RichSelectTestView {
  container: HTMLElement
  update: (props: Partial<RichSelectOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const options: RichSelectOption[] = [
  { value: 'olena', label: 'Olena', description: 'Dean of the law faculty', image: '/olena.png', group: 'Staff' },
  { value: 'taras', label: 'Taras', description: 'Lecturer', badge: 'T', group: 'Staff', disabled: true },
  { value: 'ivan', label: 'Ivan', description: 'Second year', trailing: 'CS-21', group: 'Students', keywords: ['Vanya'] },
  { value: 'iryna', label: 'Iryna', group: 'Students' },
]

/** The same RichSelect behavior in all seven adapters. `mount` renders the component inside a form. */
export function richSelectContract(
  adapter: string,
  mount: (props: RichSelectOptions, form: HTMLFormElement) => Promise<RichSelectTestView>,
  { controlled = true }: { controlled?: boolean } = {},
) {
  describe(`${adapter} RichSelect`, () => {
    let view: RichSelectTestView | undefined
    let form: HTMLFormElement
    let restore: () => void
    beforeEach(() => { restore = mockPopover() })
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
      restore()
    })
    const setup = async (props: Partial<RichSelectOptions> = {}) => {
      form = document.createElement('form')
      document.body.append(form)
      view = await mount({ options, label: 'Person', name: 'person', ...props }, form)
      await view.flush()
    }
    const one = <E extends HTMLElement>(selector: string) => view!.container.querySelector<E>(selector)!
    const trigger = () => one<HTMLButtonElement>('.catalog-picker-trigger')
    const press = async (element: HTMLElement) => {
      element.click()
      await view!.flush()
    }
    const key = async (name: string) => {
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })
      document.activeElement!.dispatchEvent(event)
      await view!.flush()
      return event
    }
    const active = () => one('[data-active="true"]')?.dataset.value
    const sent = () => new FormData(form).getAll('person')

    it('opens a list with pictures, second lines, and named groups', async () => {
      await setup()
      expect(trigger().getAttribute('aria-label')).toBe('Person')
      expect(trigger().textContent).toBe('Choose an option')
      await press(trigger())
      expect(trigger().getAttribute('aria-expanded')).toBe('true')
      expect(document.activeElement).toBe(one('[role="listbox"]'))
      const [olena] = view!.container.querySelectorAll('[role="option"]')
      expect(olena!.querySelector('img')!.getAttribute('src')).toBe('/olena.png')
      expect(olena!.querySelector('img')!.alt).toBe('')
      expect(olena!.querySelector('.catalog-picker-secondary')!.textContent).toBe('Dean of the law faculty')
      const groups = [...view!.container.querySelectorAll('[role="group"]')]
      expect(groups.map(group => document.getElementById(group.getAttribute('aria-labelledby')!)!.textContent)).toEqual(['Staff', 'Students'])
      expect(one('[role="listbox"]').getAttribute('aria-activedescendant')).toBe(olena!.id)
    })

    it('works from the keyboard: arrows skip disabled options, letters find a name, Escape changes nothing', async () => {
      const onSelectionChange = vi.fn()
      await setup({ onSelectionChange })
      trigger().focus()
      await key('ArrowDown')
      expect(active()).toBe('olena')
      await key('ArrowDown')
      expect(active()).toBe('ivan')
      await key('i')
      expect(active()).toBe('iryna')
      expect((await key('Escape')).defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(trigger())
      expect(onSelectionChange).not.toHaveBeenCalled()

      await key('ArrowDown')
      await key('End')
      await key('Enter')
      expect(onSelectionChange.mock.calls).toEqual([[['iryna']]])
      expect(trigger().getAttribute('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(trigger())
      expect(trigger().textContent).toBe('Iryna')
      expect(sent()).toEqual(['iryna'])
    })

    it('finds options by name, second line, and other words', async () => {
      await setup({ searchable: true })
      await press(trigger())
      const search = one<HTMLInputElement>('.catalog-picker-search')
      expect(document.activeElement).toBe(search)
      const type = async (text: string) => {
        search.value = text
        search.dispatchEvent(new Event('input', { bubbles: true }))
        await view!.flush()
        return [...view!.container.querySelectorAll<HTMLElement>('[role="option"]')].map(option => option.dataset.value)
      }
      expect(await type('vanya')).toEqual(['ivan'])
      expect(one('[role="status"]').textContent).toBe('1 option available.')
      expect(await type('law')).toEqual(['olena'])
      expect(await type('nobody')).toEqual([])
      expect(one('.catalog-picker-empty').hidden).toBe(false)
      await type('ivan')
      await key('Enter')
      expect(sent()).toEqual(['ivan'])
    })

    it('chooses several options, keeps the list open, and sends each value', async () => {
      const onSelectionChange = vi.fn()
      await setup({ selectionMode: 'multiple', maxShown: 1, clearable: true, onSelectionChange })
      await press(trigger())
      await press(one('[data-value="ivan"]'))
      await press(one('[data-value="taras"]'))
      await press(one('[data-value="olena"]'))
      expect(onSelectionChange.mock.lastCall).toEqual([['ivan', 'olena']])
      expect(trigger().getAttribute('aria-expanded')).toBe('true')
      expect(one('[role="listbox"]').getAttribute('aria-multiselectable')).toBe('true')
      expect(trigger().textContent).toBe('Ivan+1')
      expect(sent()).toEqual(['ivan', 'olena'])
      expect(one('[role="status"]').textContent).toBe('2 options chosen.')
      await press(one('[data-value="ivan"]'))
      expect(sent()).toEqual(['olena'])
      await press(one('.catalog-picker-clear'))
      expect(sent()).toEqual([])
      expect(document.activeElement).toBe(trigger())
    })

    it('stops an empty required form, explains the error, and returns to the first choice on reset', async () => {
      await setup({ required: true, defaultSelectedKeys: ['ivan'], clearable: true })
      expect(form.checkValidity()).toBe(true)
      await press(one('.catalog-picker-clear'))
      expect(form.checkValidity()).toBe(false)
      await view!.flush()
      expect(trigger().getAttribute('aria-invalid')).toBe('true')
      expect(document.getElementById(trigger().getAttribute('aria-describedby')!)!.textContent).toBe('Choose an option.')
      form.reset()
      await new Promise(resolve => setTimeout(resolve, 0))
      await view!.flush()
      expect(sent()).toEqual(['ivan'])
      expect(trigger().hasAttribute('aria-invalid')).toBe(false)
    })

    it.runIf(controlled)('shows the choice of its owner, also a value that the list does not have', async () => {
      const onSelectionChange = vi.fn()
      await setup({ selectedKeys: ['left'], onSelectionChange })
      expect(trigger().textContent).toBe('left')
      await press(trigger())
      await press(one('[data-value="ivan"]'))
      expect(onSelectionChange).toHaveBeenCalledWith(['ivan'])
      expect(trigger().textContent).toBe('left')
      expect(sent()).toEqual(['left'])
      await view!.update({ selectedKeys: ['ivan'] })
      expect(trigger().textContent).toBe('IvanCS-21')
    })

    it('does not open when it is read-only, and sends nothing when it is disabled', async () => {
      await setup({ readOnly: true, defaultSelectedKeys: ['ivan'] })
      await press(trigger())
      expect(trigger().getAttribute('aria-expanded')).toBe('false')
      expect(sent()).toEqual(['ivan'])
      await view!.update({ readOnly: false, disabled: true })
      expect(trigger().disabled).toBe(true)
      expect(sent()).toEqual([])
    })
  })
}
