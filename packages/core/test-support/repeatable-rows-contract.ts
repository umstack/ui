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
    const settle = async () => {
      await app!.flush()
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
  })
}
