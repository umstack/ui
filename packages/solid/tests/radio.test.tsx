import { flush } from 'solid-js'
import { render } from '@solidjs/web'
import { afterEach, expect, it } from 'vitest'
import { Radio, RadioGroup } from '../src/radio.js'

let cleanup = () => {}
afterEach(() => { cleanup(); document.body.replaceChildren() })

it('selects the uncontrolled default and restores it on form reset', () => {
  const container = document.createElement('div')
  document.body.append(container)
  cleanup = render(() => (
    <form>
      <RadioGroup name="plan" defaultValue="pro">
        <Radio value="free">Free</Radio>
        <Radio value="pro">Pro</Radio>
      </RadioGroup>
    </form>
  ), container)
  flush()
  const form = container.querySelector('form')!
  const free = container.querySelector<HTMLInputElement>('input[value="free"]')!

  expect(new FormData(form).get('plan')).toBe('pro')
  free.click()
  expect(new FormData(form).get('plan')).toBe('free')
  form.reset()
  expect(new FormData(form).get('plan')).toBe('pro')
})

it('generates a shared group name when name is omitted and sets radiogroup ARIA attributes', () => {
  const container = document.createElement('div')
  document.body.append(container)
  cleanup = render(() => (
    <div>
      <RadioGroup orientation="horizontal" disabled required>
        <Radio value="a">A</Radio>
        <Radio value="b">B</Radio>
      </RadioGroup>
      <RadioGroup>
        <Radio value="x">X</Radio>
        <Radio value="y">Y</Radio>
      </RadioGroup>
    </div>
  ), container)
  flush()

  const groups = container.querySelectorAll<HTMLElement>('[role="radiogroup"]')
  expect(groups[0]!.getAttribute('aria-orientation')).toBe('horizontal')
  expect(groups[0]!.getAttribute('aria-disabled')).toBe('true')
  expect(groups[0]!.getAttribute('aria-required')).toBe('true')
  expect(groups[1]!.getAttribute('aria-orientation')).toBe('vertical')

  const firstInputs = groups[0]!.querySelectorAll<HTMLInputElement>('input[type="radio"]')
  const secondInputs = groups[1]!.querySelectorAll<HTMLInputElement>('input[type="radio"]')
  expect(firstInputs[0]!.name).toBeTruthy()
  expect(firstInputs[0]!.name).toBe(firstInputs[1]!.name)
  expect(secondInputs[0]!.name).toBeTruthy()
  expect(secondInputs[0]!.name).toBe(secondInputs[1]!.name)
  expect(firstInputs[0]!.name).not.toBe(secondInputs[0]!.name)
})
