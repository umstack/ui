import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RepeatableRowsOptions, RepeatableRowValues } from '../src/repeatable-rows.js'

export interface RepeatableRowsContractProps
  extends Omit<RepeatableRowsOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: RepeatableRowValues[]) => void
}

export interface RepeatableRowsHarness {
  update(props: RepeatableRowsContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

const sampleFields = [
  { name: 'name', label: 'Name', placeholder: 'Full name', required: true },
  { name: 'email', label: 'Email', type: 'email' as const },
]

/** Shared RepeatableRows contract mounted inside a native form across all seven adapters. */
export function repeatableRowsContract(
  name: string,
  mount: (host: HTMLElement, props: RepeatableRowsContractProps) => RepeatableRowsHarness | Promise<RepeatableRowsHarness>,
  { controlled = true } = {},
) {
  describe(`${name} RepeatableRows`, () => {
    let host: HTMLElement
    let app: RepeatableRowsHarness | undefined

    const start = async (props: RepeatableRowsContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }
    let answer: (() => void | Promise<void>) | undefined
    const settle = async () => {
      await app!.flush()
      const accept = answer
      answer = undefined
      await accept?.()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const form = () => host.querySelector('form')!
    const rows = () => [...host.querySelectorAll<HTMLElement>('.repeatable-row')]
    const status = () => host.querySelector<HTMLElement>('.repeatable-rows-status')!
    const addBtn = () => host.querySelector<HTMLButtonElement>('[data-repeatable-action="add"]')!
    const actionBtn = (rowIndex: number, action: string) =>
      host.querySelector<HTMLButtonElement>(`.repeatable-row[data-row-index="${rowIndex}"] [data-repeatable-action="${action}"]`)!
    const fieldInput = (rowIndex: number, fieldName: string) =>
      host.querySelector<HTMLInputElement>(`.repeatable-row[data-row-index="${rowIndex}"] [data-field-name="${fieldName}"]`)!

    /** An owner that accepts every requested value, like a plain state variable. It answers in `settle`. */
    const startOwned = async (props: RepeatableRowsContractProps) => {
      let current: RepeatableRowsContractProps = {
        ...props,
        onValueChange: (value: RepeatableRowValues[]) => {
          props.onValueChange?.(value)
          current = { ...current, value }
          answer = () => app!.update(current)
        },
      }
      await start(current)
      await settle()
      return {
        update: async (next: Partial<RepeatableRowsContractProps>) => {
          current = { ...current, ...next }
          await app!.update(current)
          await settle()
        },
      }
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = answer = undefined
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('adds, copies, reorders, and removes rows with focus, announcements, and indexed FormData names', async () => {
      await start({
        name: 'members',
        label: 'Team members',
        fields: sampleFields,
        minRows: 1,
        maxRows: 3,
        defaultValue: [{ name: 'Anna', email: 'anna@edu.ua' }],
      })

      expect(rows()).toHaveLength(1)
      expect(actionBtn(0, 'remove').disabled).toBe(true)
      expect(new FormData(form()).get('members[0].name')).toBe('Anna')

      // Copy row 1 -> row 2
      actionBtn(0, 'duplicate').click()
      await settle()
      expect(rows()).toHaveLength(2)
      expect(fieldInput(1, 'name').value).toBe('Anna')
      expect(document.activeElement).toBe(fieldInput(1, 'name'))
      expect(status().textContent).toContain('Copied row 1 to row 2')

      // Edit row 2 and move it up to position 1
      fieldInput(1, 'name').value = 'Bohdan'
      fieldInput(1, 'name').dispatchEvent(new Event('input', { bubbles: true }))
      await settle()

      actionBtn(1, 'up').click()
      await settle()
      expect(new FormData(form()).get('members[0].name')).toBe('Bohdan')
      expect(new FormData(form()).get('members[1].name')).toBe('Anna')
      expect(status().textContent).toContain('Moved row 2 to position 1 of 2')

      // Add row 3 (reaches maxRows=3)
      addBtn().click()
      await settle()
      expect(rows()).toHaveLength(3)
      expect(addBtn().disabled).toBe(true)
      expect(document.activeElement).toBe(fieldInput(2, 'name'))

      // Remove row 3
      actionBtn(2, 'remove').click()
      await settle()
      expect(rows()).toHaveLength(2)
      expect(addBtn().disabled).toBe(false)
      expect(status().textContent).toContain('Removed row 3')
    })

    it('supports form reset, required minRows, disabled, and readOnly', async () => {
      const view = await start({
        name: 'members',
        label: 'Team',
        fields: sampleFields,
        defaultValue: [{ name: 'Anna', email: 'anna@edu.ua' }],
      })
      addBtn().click()
      await settle()
      expect(rows()).toHaveLength(2)

      // Cancelled reset keeps 2 rows
      const cancel = (e: Event) => e.preventDefault()
      form().addEventListener('reset', cancel)
      form().reset()
      await settle()
      expect(rows()).toHaveLength(2)
      form().removeEventListener('reset', cancel)

      // Accepted reset restores 1 row
      form().reset()
      await settle()
      expect(rows()).toHaveLength(1)
      expect(new FormData(form()).get('members[0].name')).toBe('Anna')

      // Disabled excludes from FormData
      await view.update({
        name: 'members',
        label: 'Team',
        fields: sampleFields,
        defaultValue: [{ name: 'Anna', email: 'anna@edu.ua' }],
        disabled: true,
      })
      await settle()
      expect(new FormData(form()).get('members[0].name')).toBeNull()

      // ReadOnly submits values but locks add
      await view.update({
        name: 'members',
        label: 'Team',
        fields: sampleFields,
        defaultValue: [{ name: 'Anna', email: 'anna@edu.ua' }],
        readOnly: true,
      })
      await settle()
      expect(new FormData(form()).get('members[0].name')).toBe('Anna')
      expect(fieldInput(0, 'name').readOnly).toBe(true)
    })

    it.runIf(controlled)('respects controlled mode when owner accepts or rejects updates', async () => {
      const onValueChange = vi.fn()
      const initial: RepeatableRowsContractProps = {
        name: 'members',
        label: 'Team',
        fields: sampleFields,
        value: [{ name: 'Fixed', email: 'fixed@edu.ua' }],
        onValueChange,
      }
      const view = await start(initial)
      addBtn().click()
      await settle()
      expect(onValueChange).toHaveBeenCalledWith([
        { name: 'Fixed', email: 'fixed@edu.ua' },
        { name: '', email: '' },
      ])
      expect(rows()).toHaveLength(1)

      await view.update({ ...initial, value: [{ name: 'Fixed', email: 'fixed@edu.ua' }, { name: 'Added', email: '' }] })
      await settle()
      expect(rows()).toHaveLength(2)
      expect(fieldInput(1, 'name').value).toBe('Added')
    })

    it('keeps the control and its focus while typing, and reports each edit once', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'members', label: 'Team', fields: sampleFields, defaultValue: [{ name: '', email: '' }], onValueChange })
      const field = fieldInput(0, 'name')
      field.focus()
      field.value = 'Олена'
      field.dispatchEvent(new Event('input', { bubbles: true }))
      field.dispatchEvent(new Event('change', { bubbles: true }))
      await settle()
      expect(fieldInput(0, 'name')).toBe(field)
      expect(document.activeElement).toBe(field)
      expect(onValueChange.mock.calls).toEqual([[[{ name: 'Олена', email: '' }]]])
    })

    it('names each row, uses the given words, and says why no row can be added', async () => {
      await start({
        name: 'members',
        label: 'Команда',
        maxRows: 1,
        labels: {
          rowLabel: 'Рядок {index}', duplicateText: 'Копіювати', removeText: 'Видалити', maxRows: 'Не більше ніж {max}.',
        },
        fields: [{ name: 'role', label: 'Роль', type: 'select', placeholder: 'Оберіть роль', options: [{ value: 'lead', label: 'Керівник' }] }],
        defaultValue: [{ role: '' }],
      })
      const row = rows()[0]!
      expect(row.getAttribute('role')).toBe('group')
      expect(document.getElementById(row.getAttribute('aria-labelledby')!)?.textContent).toBe('Рядок 1')
      expect([actionBtn(0, 'duplicate').textContent?.trim(), actionBtn(0, 'remove').textContent?.trim()]).toEqual(['Копіювати', 'Видалити'])
      expect(host.querySelector('.repeatable-rows-limit')?.textContent).toBe('Не більше ніж 1.')
      const select = host.querySelector<HTMLSelectElement>('select[data-field-name="role"]')!
      expect([...select.options].map(option => option.textContent?.trim())).toEqual(['Оберіть роль', 'Керівник'])
      expect(new FormData(form()).get('members[0].role')).toBe('')
    })

    it('submits a choice that is read-only, although a native select has no such state', async () => {
      await start({
        name: 'members',
        label: 'Team',
        readOnly: true,
        fields: [{ name: 'role', label: 'Role', type: 'select', options: [{ value: 'lead', label: 'Lead' }] }],
        defaultValue: [{ role: 'lead' }],
      })
      expect(host.querySelector<HTMLSelectElement>('select[data-field-name="role"]')!.disabled).toBe(true)
      expect(new FormData(form()).getAll('members[0].role')).toEqual(['lead'])
    })

    it('leads to the add button when a row is missing, and links the error to an empty required field', async () => {
      const view = await start({ name: 'members', label: 'Team', fields: sampleFields, minRows: 0, required: true })
      await view.update({ name: 'members', label: 'Team', fields: sampleFields, required: true })
      await settle()
      expect(form().checkValidity()).toBe(false)
      host.querySelector<HTMLInputElement>('.repeatable-rows-sentinel')!.focus()
      await settle()
      expect(document.activeElement).toBe(addBtn())

      addBtn().click()
      await settle()
      await view.update({ name: 'members', label: 'Team', fields: sampleFields, required: true, validationBehavior: 'aria' })
      await settle()
      const field = fieldInput(0, 'name')
      expect([field.required, field.getAttribute('aria-required'), field.getAttribute('aria-invalid')]).toEqual([false, 'true', 'true'])
      expect(document.getElementById(field.getAttribute('aria-describedby')!)?.textContent).toContain('Name')
    })

    it('returns the focus to the next row after a removal', async () => {
      await start({ name: 'members', label: 'Team', fields: sampleFields, defaultValue: [{ name: 'A' }, { name: 'B' }, { name: 'C' }] })
      const last = fieldInput(2, 'name')
      actionBtn(1, 'remove').focus()
      actionBtn(1, 'remove').click()
      await settle()
      expect([fieldInput(1, 'name').value, document.activeElement === last, fieldInput(1, 'name') === last]).toEqual(['C', true, true])
    })

    it.runIf(controlled)('keeps the caret, and moves rows and focus only after the owner agrees', async () => {
      const props: RepeatableRowsContractProps = { name: 'members', label: 'Team', fields: sampleFields, value: [{ name: 'An', email: '' }, { name: 'Bo', email: '' }] }
      const view = await start(props)
      const [first, second] = rows()
      actionBtn(0, 'down').focus()
      actionBtn(0, 'down').click()
      await settle()
      // Refused: the same rows, no announcement of a move that did not happen.
      expect([rows()[0] === first, rows()[1] === second, status().textContent]).toEqual([true, true, ''])
      actionBtn(0, 'down').click()
      await view.update({ ...props, value: [{ name: 'Bo', email: '' }, { name: 'An', email: '' }] })
      await settle()
      expect([rows()[0] === second, rows()[1] === first]).toEqual([true, true])
      expect(status().textContent).toContain('Moved row 1 to position 2 of 2')
    })

    it.runIf(controlled)('keeps the caret while a controlled owner accepts every key', async () => {
      await startOwned({ name: 'members', label: 'Team', fields: sampleFields, value: [{ name: 'Ola', email: '' }] })
      const field = fieldInput(0, 'name')
      field.focus()
      field.value = 'Olha'
      field.setSelectionRange(3, 3)
      field.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect([field.value, field.selectionStart, fieldInput(0, 'name') === field]).toEqual(['Olha', 3, true])
    })
  })
}

export const rowContentFields = [{ name: 'bio', label: 'Biography' }, { name: 'lead', label: 'Leads the team' }]

/**
 * Rows with content written by the application. Every adapter renders the same content through its own API:
 * a `textarea` for `bio` and a checkbox with the value `yes` for `lead`, both with `repeatableControl` attributes,
 * and an `output` with the biography.
 */
export function repeatableRowContentContract(
  name: string,
  mount: (host: HTMLElement, props: RepeatableRowsContractProps) => RepeatableRowsHarness | Promise<RepeatableRowsHarness>,
) {
  describe(`${name} RepeatableRows with their own content`, () => {
    let host: HTMLElement
    let app: RepeatableRowsHarness

    const settle = async () => {
      await app.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app.flush()
    }
    const row = (index: number) => host.querySelectorAll<HTMLElement>('.repeatable-row')[index]!
    const bio = (index: number) => row(index).querySelector('textarea')!
    const lead = (index: number) => row(index).querySelector<HTMLInputElement>('input[type="checkbox"]')!
    const press = async (index: number, action: string) => {
      row(index).querySelector<HTMLButtonElement>(`[data-repeatable-action="${action}"]`)!.click()
      await settle()
    }
    const submitted = () => [...new FormData(host.querySelector('form')!)]

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app.destroy()
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('edits, submits, copies, moves, and resets controls that the application renders', async () => {
      const onValueChange = vi.fn()
      app = await mount(host, {
        name: 'team',
        label: 'Team',
        fields: rowContentFields,
        defaultValue: [{ bio: 'Викладачка' }, { bio: 'Student', lead: 'yes' }],
        onValueChange,
      })
      await settle()
      expect(host.querySelector('.repeatable-field')).toBeNull()
      expect([bio(0).value, lead(0).checked, bio(1).value, lead(1).checked]).toEqual(['Викладачка', false, 'Student', true])

      const first = bio(0)
      first.focus()
      first.value = 'Доцентка'
      first.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(onValueChange).toHaveBeenLastCalledWith([{ bio: 'Доцентка', lead: '' }, { bio: 'Student', lead: 'yes' }])
      expect(row(0).querySelector('output')!.textContent).toBe('Доцентка')
      expect([bio(0) === first, document.activeElement === first]).toEqual([true, true])
      lead(0).click()
      await settle()
      expect(lead(0).checked).toBe(true)
      expect(submitted()).toEqual([
        ['team[0].bio', 'Доцентка'], ['team[0].lead', 'yes'], ['team[1].bio', 'Student'], ['team[1].lead', 'yes'],
      ])

      await press(0, 'down')
      expect(bio(1)).toBe(first)
      expect(submitted()[0]).toEqual(['team[0].bio', 'Student'])
      await press(1, 'duplicate')
      expect(bio(2).value).toBe('Доцентка')
      expect(document.activeElement).toBe(bio(2))
      expect(new Set([...host.querySelectorAll('textarea')].map(control => control.id)).size).toBe(3)

      host.querySelector('form')!.reset()
      await settle()
      expect([bio(0).value, bio(1).value, lead(1).checked]).toEqual(['Викладачка', 'Student', true])
    })
  })
}
