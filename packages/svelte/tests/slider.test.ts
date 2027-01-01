import { flushSync, mount, tick, unmount } from 'svelte'
import { expect, it } from 'vitest'
import Slider from '../src/Slider.svelte'

it('fills ranges narrower than one unit proportionally', async () => {
  const container = document.createElement('div'); document.body.append(container)
  const app = mount(Slider, { target: container, props: { 'aria-label': 'Opacity', min: 0, max: 0.5, step: 0.05, value: 0.25 } })
  try {
    flushSync()
    expect(container.querySelector('input')!.style.getPropertyValue('--slider-percent')).toBe('50%')
  } finally { await unmount(app); container.remove() }
})

it('restores default value, fill, and label on native form reset unless cancelled', async () => {
  const form = document.createElement('form'); document.body.append(form)
  const app = mount(Slider, {
    target: form,
    props: { name: 'volume', label: 'Volume', showValue: true, min: 0, max: 100, value: 40 },
  })
  try {
    flushSync()
    const input = form.querySelector<HTMLInputElement>('input[type="range"]')!
    const label = () => form.querySelector('.slider-value')!.textContent

    input.value = '80'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    flushSync()
    expect(input.style.getPropertyValue('--slider-percent')).toBe('80%')
    expect(label()).toBe('80')

    // Cancelled reset keeps current state.
    const cancel = (e: Event) => e.preventDefault()
    form.addEventListener('reset', cancel, { once: true })
    form.reset()
    await new Promise(resolve => setTimeout(resolve))
    await tick()
    flushSync()
    expect(input.style.getPropertyValue('--slider-percent')).toBe('80%')
    expect(label()).toBe('80')

    // Accepted reset restores default value, fill, and label.
    form.reset()
    await new Promise(resolve => setTimeout(resolve))
    await tick()
    flushSync()
    expect(input.value).toBe('40')
    expect(input.style.getPropertyValue('--slider-percent')).toBe('40%')
    expect(label()).toBe('40')
  } finally { await unmount(app); form.remove() }
})
