import { render } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Radio, RadioGroup, type RadioGroupProps } from '../src/radio.js'

const disposers: Array<() => void> = []

afterEach(() => {
  for (const dispose of disposers.splice(0).reverse()) dispose()
  document.body.replaceChildren()
})

function mountGroup(
  initial: Omit<RadioGroupProps, 'children'> = {},
  options: Array<{ value: string; label: string; disabled?: boolean; description?: string }> = [
    { value: 'a', label: 'Alpha', description: 'First choice' },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma' },
  ],
) {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal(initial)
  disposers.push(render(() => (
    <form>
      <RadioGroup {...props()}>
        {options.map(opt => (
          <Radio value={opt.value} disabled={opt.disabled} description={opt.description}>
            {opt.label}
          </Radio>
        ))}
      </RadioGroup>
    </form>
  ), container))
  flush()
  return {
    container,
    form: () => container.querySelector('form')!,
    group: () => container.querySelector<HTMLElement>('[role="radiogroup"]')!,
    radios: () => [...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')],
    update(next: Partial<Omit<RadioGroupProps, 'children'>>) {
      setProps(prev => ({ ...prev, ...next }))
      flush()
    },
  }
}

describe('Solid RadioGroup', () => {
  it('assigns a unique shared name per group and exposes radiogroup orientation, required, and description markup', () => {
    const container = document.createElement('div')
    document.body.append(container)
    disposers.push(render(() => (
      <div>
        <RadioGroup orientation="horizontal" required aria-label="First group">
          <Radio value="a" description="Alpha details">Alpha</Radio>
          <Radio value="b">Beta</Radio>
        </RadioGroup>
        <RadioGroup aria-label="Second group">
          <Radio value="x">X</Radio>
          <Radio value="y">Y</Radio>
        </RadioGroup>
      </div>
    ), container))
    flush()

    const groups = [...container.querySelectorAll<HTMLElement>('[role="radiogroup"]')]
    expect(groups[0]!.getAttribute('aria-orientation')).toBe('horizontal')
    expect(groups[0]!.getAttribute('aria-required')).toBe('true')
    expect(groups[1]!.getAttribute('aria-orientation')).toBe('vertical')

    const first = [...groups[0]!.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
    const second = [...groups[1]!.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
    expect(first[0]!.name).not.toBe('')
    expect(first[0]!.name).toBe(first[1]!.name)
    expect(first[0]!.required).toBe(true)
    expect(second[0]!.name).not.toBe('')
    expect(second[0]!.name).toBe(second[1]!.name)
    expect(first[0]!.name).not.toBe(second[0]!.name)
    expect(groups[0]!.querySelector('.radio-description')?.textContent).toBe('Alpha details')
  })

  it('supports uncontrolled single selection, FormData submission, and native form reset restoration', () => {
    const onValueChange = vi.fn()
    const onChange = vi.fn()
    const view = mountGroup({
      name: 'plan',
      defaultValue: 'a',
      onChange,
      onValueChange,
    })

    const [a, b, c] = view.radios()
    expect(a!.checked).toBe(true)
    expect(b!.checked).toBe(false)
    expect(c!.checked).toBe(false)
    expect(new FormData(view.form()).get('plan')).toBe('a')

    b!.click()
    flush()
    expect(a!.checked).toBe(false)
    expect(b!.checked).toBe(true)
    expect(onChange).toHaveBeenCalledExactlyOnceWith('b')
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('b')
    expect(new FormData(view.form()).get('plan')).toBe('b')

    c!.click()
    flush()
    expect(b!.checked).toBe(false)
    expect(c!.checked).toBe(true)
    expect(new FormData(view.form()).get('plan')).toBe('c')

    view.form().reset()
    flush()
    expect(a!.checked).toBe(true)
    expect(b!.checked).toBe(false)
    expect(c!.checked).toBe(false)
    expect(new FormData(view.form()).get('plan')).toBe('a')
  })

  it('enforces controlled value ownership when parent rejects or accepts updates', () => {
    const onValueChange = vi.fn()
    const view = mountGroup({
      name: 'tier',
      value: 'a',
      onValueChange,
    })

    const [a, b] = view.radios()
    expect(a!.checked).toBe(true)
    expect(b!.checked).toBe(false)

    // Parent rejects selection change -> callback fires, DOM stays on controlled value
    b!.click()
    flush()
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('b')
    expect(a!.checked).toBe(true)
    expect(b!.checked).toBe(false)
    expect(new FormData(view.form()).get('tier')).toBe('a')

    // Parent accepts selection change
    view.update({ value: 'b' })
    expect(a!.checked).toBe(false)
    expect(b!.checked).toBe(true)
    expect(new FormData(view.form()).get('tier')).toBe('b')
  })

  it('enforces disabled individual radios and disabled radio groups', () => {
    const onValueChange = vi.fn()
    const view = mountGroup(
      { name: 'size', defaultValue: 'a', onValueChange },
      [
        { value: 'a', label: 'Small' },
        { value: 'b', label: 'Medium', disabled: true },
        { value: 'c', label: 'Large' },
      ],
    )

    const [a, b, c] = view.radios()
    expect(a!.disabled).toBe(false)
    expect(b!.disabled).toBe(true)
    expect(c!.disabled).toBe(false)

    // Clicking disabled radio does nothing
    b!.click()
    flush()
    expect(a!.checked).toBe(true)
    expect(b!.checked).toBe(false)
    expect(onValueChange).not.toHaveBeenCalled()

    // Enabled sibling still works
    c!.click()
    flush()
    expect(c!.checked).toBe(true)
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('c')

    // Disabling the entire group disables all radios, sets ARIA/data attrs, and excludes from FormData
    view.update({ disabled: true })
    expect(view.group().getAttribute('aria-disabled')).toBe('true')
    expect(view.group().dataset.disabled).toBe('true')
    expect(view.radios().every(radio => radio.disabled)).toBe(true)
    expect(new FormData(view.form()).has('size')).toBe(false)
  })
})
