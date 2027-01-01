import { act, startTransition, Suspense, use, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { Autocomplete } from '../src/autocomplete.js'

let cleanup = () => {}
afterEach(() => { cleanup(); document.body.replaceChildren() })

it('selects a suggestion on click only', () => {
  const change = vi.fn()
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  cleanup = () => flushSync(() => root.unmount())
  const items = [{ value: 'apple', label: 'Apple' }, { value: 'banana', label: 'Banana' }]
  flushSync(() => root.render(<Autocomplete items={items} onSelectionChange={change} />))
  const input = container.querySelector('input')!
  flushSync(() => input.focus())
  const option = container.querySelector<HTMLElement>('[data-value="banana"]')!

  flushSync(() => option.dispatchEvent(new MouseEvent('mousedown', { button: 2, bubbles: true, cancelable: true })))
  expect(change).not.toHaveBeenCalled()
  flushSync(() => option.click())
  expect(change.mock.calls).toEqual([['banana', 'Banana']])
  expect(input.value).toBe('Banana')
})

const fruit = ['Apple', 'Banana', 'Cherry'].map(label => ({ value: label.toLowerCase(), label }))
async function open(node: (items: typeof fruit) => ReactNode) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const draw = (items: typeof fruit) => { root.render(node(items)) }
  const render = (items: typeof fruit) => act(async () => { draw(items) })
  cleanup = () => { act(() => root.unmount()); vi.unstubAllGlobals() }
  await render(fruit)
  const input = container.querySelector('input')!
  await act(async () => { input.focus() })
  const press = (key: string) => act(async () => { input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })) })
  const active = () => container.querySelector<HTMLElement>('[data-active]')
  return { container, input, draw, render, press, active }
}

it.each(['click', 'Enter'])('selects the option on screen by %s while a transition with other items waits', async how => {
  const change = vi.fn()
  const never = new Promise<never>(() => {})
  const Wait = ({ waiting }: { waiting: boolean }) => { if (waiting) use(never); return null }
  const view = await open(items => (
    <Suspense><Autocomplete items={items} onSelectionChange={change} /><Wait waiting={items !== fruit} /></Suspense>
  ))
  await act(async () => { startTransition(() => { view.draw([{ value: 'other', label: 'Other' }]) }) })
  const option = view.container.querySelector<HTMLElement>('[role="option"]')!
  expect(option.dataset.value).toBe('apple')
  if (how === 'click') await act(async () => { option.click() })
  else { await view.press('ArrowDown'); await view.press('Enter') }
  expect(change.mock.calls).toEqual([['apple', 'Apple']])
})

it('moves the active option without rendering the options again, and keeps its place when they change', async () => {
  let reads = 0
  const counted = fruit.map(({ value, label }) => ({ value, get label() { reads++; return label } }))
  const view = await open(items => <Autocomplete items={items === fruit ? counted : items} />)
  reads = 0
  await view.press('ArrowDown')
  await view.press('ArrowDown')
  expect(reads).toBe(0)
  expect(view.active()!.dataset.value).toBe('banana')
  expect(view.input.getAttribute('aria-activedescendant')).toBe(view.active()!.id)
  await view.render([...fruit].reverse().slice(1).concat({ value: 'date', label: 'Date' }))
  expect(view.container.querySelectorAll('[data-active]')).toHaveLength(1)
  expect(view.active()!.dataset.value).toBe('apple')
  await view.press('ArrowUp')
  expect(view.active()!.dataset.value).toBe('banana')
  await view.press('Escape')
  expect(view.active()).toBeNull()
  expect(view.input.hasAttribute('aria-activedescendant')).toBe(false)
})
