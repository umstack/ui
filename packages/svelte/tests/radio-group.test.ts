import { flushSync, mount, unmount } from 'svelte'
import { afterEach, expect, it } from 'vitest'
import Harness from './RadioGroupHarness.svelte'

afterEach(() => document.body.replaceChildren())

it('generates a shared name for native radio grouping when name is omitted', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container })
  flushSync()

  const groups = container.querySelectorAll('.radio-group')
  const firstRadios = [...groups[0]!.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
  const secondRadios = [...groups[1]!.querySelectorAll<HTMLInputElement>('input[type="radio"]')]

  expect(firstRadios[0]!.name).toBeTruthy()
  expect(firstRadios[0]!.name).toBe(firstRadios[1]!.name)
  expect(secondRadios[0]!.name).toBeTruthy()
  expect(secondRadios[0]!.name).toBe(secondRadios[1]!.name)
  expect(firstRadios[0]!.name).not.toBe(secondRadios[0]!.name)

  firstRadios[1]!.click()
  flushSync()
  expect(firstRadios[0]!.checked).toBe(false)
  expect(firstRadios[1]!.checked).toBe(true)

  await unmount(app)
})

it('uses the explicit name prop for FormData submission', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { name: 'plan', value: 'b' } })
  flushSync()

  const form = container.querySelector('form')!
  expect(new FormData(form).get('plan')).toBe('b')
  await unmount(app)
})
