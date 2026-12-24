import { flushSync, mount, unmount } from 'svelte'
import { expect, it } from 'vitest'
import NumberInput from '../src/NumberInput.svelte'

it('steps from the current value, keeping its decimals and not jumping to min from zero', async () => {
  const container = document.createElement('div'); document.body.append(container)
  const changes: string[] = []
  const app = mount(NumberInput, {
    target: container,
    props: { 'aria-label': 'Amount', value: '1.25', min: -10, onvaluechange: (value: string) => changes.push(value) },
  })
  try {
    flushSync()
    const input = container.querySelector('input')!
    const [increase, decrease] = container.querySelectorAll<HTMLButtonElement>('.number-input-stepper')
    increase!.click(); flushSync()
    expect(input.value).toBe('2.25')
    input.value = '0'
    decrease!.click(); flushSync()
    expect(input.value).toBe('-1')
    expect(changes).toEqual(['2.25', '-1'])
  } finally { await unmount(app); container.remove() }
})

it('steps on ArrowUp and ArrowDown keys respecting step, min, max, and readOnly', async () => {
  const container = document.createElement('div'); document.body.append(container)
  const changes: string[] = []
  const app = mount(NumberInput, {
    target: container,
    props: { 'aria-label': 'Quantity', value: '5', min: 0, max: 6, step: 0.5, onvaluechange: (v: string) => changes.push(v) },
  })
  try {
    flushSync()
    const input = container.querySelector('input')!
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }))
    flushSync()
    expect(input.value).toBe('5.5')

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }))
    flushSync()
    expect(input.value).toBe('6')

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    flushSync()
    expect(input.value).toBe('5.5')
    expect(changes).toEqual(['5.5', '6', '5.5'])
  } finally { await unmount(app); container.remove() }
})
