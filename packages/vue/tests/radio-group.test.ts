import { createApp, h, nextTick, ref } from 'vue'
import { afterEach, expect, it } from 'vitest'
import RadioGroup from '../src/RadioGroup.vue'
import Radio from '../src/Radio.vue'

afterEach(() => document.body.replaceChildren())

it('generates a shared name for native radio grouping when name is omitted', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const firstValue = ref<string | undefined>('a')
  const app = createApp({
    render: () => h('div', [
      h(RadioGroup, {
        modelValue: firstValue.value,
        'onUpdate:modelValue': (v: string | undefined) => { firstValue.value = v },
      }, () => [
        h(Radio, { value: 'a' }, () => 'A'),
        h(Radio, { value: 'b' }, () => 'B'),
      ]),
      h(RadioGroup, null, () => [
        h(Radio, { value: 'x' }, () => 'X'),
        h(Radio, { value: 'y' }, () => 'Y'),
      ]),
    ]),
  })
  app.mount(container)
  await nextTick()

  const groups = container.querySelectorAll('.radio-group')
  const firstRadios = [...groups[0]!.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
  const secondRadios = [...groups[1]!.querySelectorAll<HTMLInputElement>('input[type="radio"]')]

  expect(firstRadios[0]!.name).toBeTruthy()
  expect(firstRadios[0]!.name).toBe(firstRadios[1]!.name)
  expect(secondRadios[0]!.name).toBeTruthy()
  expect(secondRadios[0]!.name).toBe(secondRadios[1]!.name)
  expect(firstRadios[0]!.name).not.toBe(secondRadios[0]!.name)

  firstRadios[1]!.click()
  await nextTick()
  expect(firstValue.value).toBe('b')
  expect(firstRadios[0]!.checked).toBe(false)
  expect(firstRadios[1]!.checked).toBe(true)

  app.unmount()
})

it('uses the explicit name prop for FormData submission', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({
    render: () => h('form', [
      h(RadioGroup, { name: 'plan', modelValue: 'pro' }, () => [
        h(Radio, { value: 'free' }, () => 'Free'),
        h(Radio, { value: 'pro' }, () => 'Pro'),
      ]),
    ]),
  })
  app.mount(container)
  await nextTick()

  const form = container.querySelector('form')!
  expect(new FormData(form).get('plan')).toBe('pro')
  app.unmount()
})
