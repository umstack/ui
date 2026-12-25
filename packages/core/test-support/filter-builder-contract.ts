import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FilterBuilderOptions } from '../src/filter-builder.js'
import { createFilterGroup, parseFilterGroup } from '../src/filter-model.js'
import type { FilterFieldDefinition, FilterGroup } from '../src/filter-model.js'

export interface FilterBuilderContractProps extends Partial<FilterBuilderOptions> {
  fields: readonly FilterFieldDefinition[]
  name?: string
  onValueChange?: (group: FilterGroup) => void
}

export interface FilterBuilderMount {
  update: (next: FilterBuilderContractProps) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

const sampleFields: FilterFieldDefinition[] = [
  { name: 'title', label: 'Title', type: 'text' },
  { name: 'credits', label: 'Credits', type: 'number' },
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'closed', label: 'Closed' },
    ],
  },
]

export function filterBuilderContract(
  adapter: string,
  mount: (host: HTMLElement, initial: FilterBuilderContractProps) => FilterBuilderMount | Promise<FilterBuilderMount>,
  options: { controlled?: boolean } = {},
): void {
  describe(`${adapter} FilterBuilder contract`, () => {
    let view: FilterBuilderMount | undefined

    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    it('adds conditions, switches AND/OR, nests groups, edits values, and serializes into FormData', async () => {
      const host = document.createElement('div')
      document.body.append(host)
      const onValueChange = vi.fn()
      view = await mount(host, {
        label: 'Course filters',
        name: 'filters',
        fields: sampleFields,
        onValueChange,
      })

      const form = host.querySelector('form')!
      // Add a condition.
      host.querySelector<HTMLButtonElement>('[data-fb-action="add-rule"]')!.click()
      await view.flush()
      expect(host.querySelectorAll('.filter-builder-rule')).toHaveLength(1)

      // Enter a value into the rule input.
      const input = host.querySelector<HTMLInputElement>('.filter-builder-input')!
      input.value = 'Algebra'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await view.flush()

      // Switch root combinator to OR.
      host.querySelector<HTMLButtonElement>('[data-fb-action="combinator"][data-fb-combinator="or"]')!.click()
      await view.flush()

      // Add a nested group.
      host.querySelector<HTMLButtonElement>('[data-fb-action="add-group"]')!.click()
      await view.flush()
      expect(host.querySelectorAll('.filter-builder-group')).toHaveLength(2)

      const submitted = parseFilterGroup(String(new FormData(form).get('filters')))
      expect(submitted?.combinator).toBe('or')
      expect(submitted?.items).toHaveLength(2)
      expect(submitted?.items[0]).toMatchObject({ kind: 'rule', field: 'title', value: 'Algebra' })
      expect(onValueChange).toHaveBeenCalled()
    })

    it('enforces required validation, readOnly/disabled guards, and form reset', async () => {
      const host = document.createElement('div')
      document.body.append(host)
      const initial = createFilterGroup('and', [{ id: 'r1', kind: 'rule', field: 'status', operator: 'equals', value: 'open' }], 'root')
      view = await mount(host, {
        label: 'Course filters',
        name: 'filters',
        fields: sampleFields,
        required: true,
      })

      const form = host.querySelector('form')!
      expect(form.checkValidity()).toBe(false)

      await view.update({
        label: 'Course filters',
        name: 'filters',
        fields: sampleFields,
        readOnly: true,
      })
      const addBtn = host.querySelector<HTMLButtonElement>('[data-fb-action="add-rule"]')!
      expect(addBtn.disabled).toBe(true)

      await view.destroy()
      host.replaceChildren()
      view = await mount(host, {
        label: 'Course filters',
        name: 'filters',
        fields: sampleFields,
        defaultValue: initial,
      })
      const resetForm = host.querySelector('form')!
      expect(host.querySelectorAll('.filter-builder-rule')).toHaveLength(1)
      host.querySelector<HTMLButtonElement>('[data-fb-action="clear"]')!.click()
      await view.flush()
      expect(host.querySelectorAll('.filter-builder-rule')).toHaveLength(0)

      vi.useFakeTimers()
      try {
        resetForm.reset()
        vi.runAllTimers()
      } finally {
        vi.useRealTimers()
      }
      await view.flush()
      expect(host.querySelectorAll('.filter-builder-rule')).toHaveLength(1)
    })

    if (options.controlled !== false) {
      it('preserves controlled value when owner does not update prop', async () => {
        const host = document.createElement('div')
        document.body.append(host)
        const locked = createFilterGroup('and', [], 'root')
        const onValueChange = vi.fn()
        view = await mount(host, {
          label: 'Filters',
          name: 'filters',
          fields: sampleFields,
          value: locked,
          onValueChange,
        })

        host.querySelector<HTMLButtonElement>('[data-fb-action="add-rule"]')!.click()
        await view.flush()
        expect(onValueChange).toHaveBeenCalledTimes(1)
        expect(host.querySelectorAll('.filter-builder-rule')).toHaveLength(0)
      })
    }
  })
}
