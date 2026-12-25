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

    const values = [
      { value: 'open', label: 'Open' },
      { value: 'Kyiv, Ukraine', label: 'Kyiv, Ukraine' },
    ]
    const sample = (): FilterGroup => createFilterGroup('and', [
      { id: 'a', kind: 'rule', field: 'title', operator: 'contains', value: 'Algebra' },
      { id: 'b', kind: 'rule', field: 'credits', operator: 'gte', value: '2.5' },
      { id: 'c', kind: 'rule', field: 'status', operator: 'equals', value: 'open' },
    ], 'root')
    const start = async (props: Partial<FilterBuilderContractProps> = {}) => {
      const host = document.createElement('div')
      document.body.append(host)
      const all: FilterBuilderContractProps = { label: 'Course filters', name: 'filters', fields: sampleFields, defaultValue: sample(), ...props }
      view = await mount(host, all)
      await view.flush()
      const form = host.querySelector('form')!
      return {
        host,
        form,
        all,
        control: <T extends HTMLElement = HTMLInputElement>(id: string, role: string) => host.querySelector<T>(`[data-fb-rule-id="${id}"][data-fb-role="${role}"]`)!,
        button: (action: string, id: string) => host.querySelector<HTMLButtonElement>(`[data-fb-action="${action}"][data-fb-id="${id}"]`)!,
        submitted: () => parseFilterGroup(String(new FormData(form).get('filters'))),
      }
    }
    const choose = async (select: HTMLSelectElement, value: string) => {
      select.focus()
      select.value = value
      select.dispatchEvent(new Event('change', { bubbles: true }))
      await view!.flush()
    }
    const type = (input: HTMLInputElement, value: string, caret = value.length) => {
      input.focus()
      input.value = value
      input.setSelectionRange(caret, caret)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }

    it('keeps focus in the control that changed a condition, and names every row', async () => {
      const { host, control } = await start()
      const field = control<HTMLSelectElement>('a', 'field')
      await choose(control<HTMLSelectElement>('a', 'operator'), 'isEmpty')
      expect(document.activeElement).toBe(control('a', 'operator'))
      expect(control('a', 'value')).toBeNull()
      await choose(field, 'credits')
      expect(control('a', 'field')).toBe(field)
      expect(document.activeElement).toBe(field)
      expect([...host.querySelectorAll('.filter-builder-rule')].map(row => `${row.getAttribute('role')} ${row.getAttribute('aria-label')}`))
        .toEqual(['group Condition 1', 'group Condition 2', 'group Condition 3'])
    })

    it('shows new texts and options at once and leaves the field that is being edited alone', async () => {
      const { host, all, control } = await start()
      const input = control('a', 'value')
      type(input, 'Algebra II', 3)
      await view!.flush()
      await view!.update({
        ...all,
        fields: [
          { ...sampleFields[0]!, label: 'Назва', placeholder: 'Введіть назву' },
          sampleFields[1]!,
          { ...sampleFields[2]!, options: [{ value: 'open', label: 'Відкрито' }, { value: 'closed', label: 'Закрито' }] },
        ],
        labels: {
          removeRule: 'Вилучити умову', clear: 'Очистити все', addGroup: 'Додати групу', selectField: 'Поле',
          rule: position => `Умова ${position}`, operators: { contains: 'містить' },
        },
      })
      await view!.flush()
      expect(control('a', 'value')).toBe(input)
      expect(document.activeElement).toBe(input)
      expect([input.value, input.selectionStart, input.placeholder]).toEqual(['Algebra II', 3, 'Введіть назву'])
      const text = host.textContent
      for (const word of ['Назва', 'Відкрито', 'Очистити все', 'Додати групу', 'містить']) expect(text).toContain(word)
      expect(host.querySelector('.filter-builder-remove-rule')!.getAttribute('aria-label')).toBe('Вилучити умову')
      expect(control('a', 'field').getAttribute('aria-label')).toBe('Поле')
      expect(host.querySelector('.filter-builder-rule')!.getAttribute('aria-label')).toBe('Умова 1')
    })

    it('moves focus to the neighbour after a removal and announces every removal', async () => {
      const { host, button } = await start()
      const status = host.querySelector('.filter-builder-status')!
      for (const [removed, focused] of [['b', 'c'], ['c', 'a']] as const) {
        const before = status.textContent
        button('remove-rule', removed).click()
        await view!.flush()
        expect(document.activeElement).toBe(button('remove-rule', focused))
        expect(status.textContent).toContain('Condition removed.')
        expect(status.textContent).not.toBe(before)
      }
      button('remove-rule', 'a').click()
      await view!.flush()
      expect(document.activeElement).toBe(button('add-rule', 'root'))
    })

    it('picks several values with checkboxes and keeps a value with a comma whole', async () => {
      const { host, control, submitted } = await start({ fields: [{ ...sampleFields[2]!, options: values }], defaultValue: createFilterGroup('and', [{ id: 'c', kind: 'rule', field: 'status', operator: 'equals', value: 'open' }], 'root') })
      await choose(control<HTMLSelectElement>('c', 'operator'), 'in')
      const boxes = [...host.querySelectorAll<HTMLInputElement>('[data-fb-role="values"]')]
      expect(boxes.map(box => [box.value, box.checked])).toEqual([['open', true], ['Kyiv, Ukraine', false]])
      boxes[1]!.click()
      await view!.flush()
      expect(submitted()!.items[0]).toMatchObject({ operator: 'in', values: ['open', 'Kyiv, Ukraine'] })
    })

    it('shows and submits a stored condition that the fields no longer describe, and asks to fix it', async () => {
      const stored = createFilterGroup('and', [
        { id: 'c', kind: 'rule', field: 'status', operator: 'equals', value: 'archived' },
        { id: 'x', kind: 'rule', field: 'teacher', operator: 'contains', value: 'Olena' },
      ], 'root')
      const { host, form, control, submitted } = await start({ defaultValue: stored })
      expect(control('c', 'value').value).toBe('archived')
      expect([control('x', 'field').value, control('x', 'value').value]).toEqual(['teacher', 'Olena'])
      expect(submitted()).toEqual(stored)

      // The form cannot send a condition that would not be applied, and names the control to fix.
      expect(form.checkValidity()).toBe(false)
      await view!.flush()
      const error = host.querySelector('.filter-builder-error')!
      expect(error.textContent).toBe('Complete all filter conditions.')
      expect([...host.querySelectorAll('[aria-invalid="true"]')]).toEqual([control('x', 'field')])
      expect(control('x', 'field').getAttribute('aria-describedby')).toBe(error.id)
      host.querySelector<HTMLInputElement>('.filter-builder-value')!.focus()
      expect(document.activeElement).toBe(control('x', 'field'))
    })

    it('accepts decimals and does not take focus from another field that failed', async () => {
      const { form, control } = await start()
      expect(control('b', 'value').validity.valid).toBe(true)
      expect(form.checkValidity()).toBe(true)
      type(control('a', 'value'), '')
      await view!.flush()
      const other = document.createElement('input')
      form.prepend(other)
      other.focus()
      expect(form.checkValidity()).toBe(false)
      await view!.flush()
      expect(document.activeElement).toBe(other)
    })

    if (options.controlled !== false) {
      it('keeps the caret while a controlled owner accepts typing, and restores the text when it refuses', async () => {
        let accept = true
        let accepted: void | Promise<void> = undefined
        const props: Partial<FilterBuilderContractProps> = { value: sample(), defaultValue: undefined }
        const { all, control }: Awaited<ReturnType<typeof start>> = await start({ ...props, onValueChange: next => { if (accept) accepted = view!.update({ ...all, value: next }) } })
        const input = control('a', 'value')
        type(input, 'AlXgebra', 3)
        await accepted
        await view!.flush()
        expect(control('a', 'value')).toBe(input)
        expect([input.value, input.selectionStart]).toEqual(['AlXgebra', 3])
        accept = false
        type(input, 'AlXYgebra', 4)
        await view!.flush()
        expect(input.value).toBe('AlXgebra')
      })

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
