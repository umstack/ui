import { createApp, h, nextTick, ref } from 'vue'
import { expect, it } from 'vitest'
import Slider from '../src/Slider.vue'

it('fills ranges narrower than one unit proportionally', async () => {
  const container = document.createElement('div'); document.body.append(container)
  const app = createApp({ render: () => h(Slider, { ariaLabel: 'Opacity', min: 0, max: 0.5, step: 0.05, modelValue: 0.25 }) })
  try {
    app.mount(container); await nextTick()
    expect(container.querySelector('input')!.style.getPropertyValue('--slider-percent')).toBe('50%')
  } finally { app.unmount(); container.remove() }
})

it('restores default value, fill, and label on native form reset unless cancelled', async () => {
  const container = document.createElement('div'); document.body.append(container)
  const volume = ref(40)
  const app = createApp({
    render: () => h('form', [
      h(Slider, {
        name: 'volume',
        label: 'Volume',
        showValue: true,
        min: 0,
        max: 100,
        modelValue: volume.value,
        'onUpdate:modelValue': (next: number | undefined) => { if (next !== undefined) volume.value = next },
      }),
    ]),
  })
  try {
    app.mount(container); await nextTick()
    const form = container.querySelector('form')!
    const input = container.querySelector<HTMLInputElement>('input[type="range"]')!
    const label = () => container.querySelector('.slider-value')!.textContent

    input.value = '80'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(volume.value).toBe(80)
    expect(input.style.getPropertyValue('--slider-percent')).toBe('80%')
    expect(label()).toBe('80')

    // Cancelled reset keeps current state.
    const cancel = (e: Event) => e.preventDefault()
    form.addEventListener('reset', cancel, { once: true })
    form.reset()
    await new Promise(resolve => setTimeout(resolve))
    await nextTick()
    await Promise.resolve()
    await nextTick()
    expect(volume.value).toBe(80)
    expect(input.style.getPropertyValue('--slider-percent')).toBe('80%')
    expect(label()).toBe('80')

    // Accepted reset restores initial default value, fill, and label.
    form.reset()
    await new Promise(resolve => setTimeout(resolve))
    await nextTick()
    await Promise.resolve()
    await nextTick()
    expect(volume.value).toBe(40)
    expect(input.value).toBe('40')
    expect(input.style.getPropertyValue('--slider-percent')).toBe('40%')
    expect(label()).toBe('40')
  } finally { app.unmount(); container.remove() }
})
