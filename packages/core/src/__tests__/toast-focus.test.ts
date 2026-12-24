import { afterEach, expect, it } from 'vitest'
import { restoreToastFocus } from '../toast-focus.js'

afterEach(() => document.body.replaceChildren())

function setup(closeable: boolean[]) {
  document.body.innerHTML = `
    <button id="launch"></button><input>
    <div id="region">${closeable.map(close => `<div class="toast">${close ? '<button class="toast-close"></button>' : ''}</div>`).join('')}</div>`
  const region = document.querySelector<HTMLElement>('#region')!
  return {
    region,
    launch: document.querySelector<HTMLElement>('#launch')!,
    field: document.querySelector('input')!,
    closeIn: (index: number) => region.children[index]!.querySelector('button'),
  }
}

it('prefers the toast that took the place, then the one before it, then any closeable toast', () => {
  const { region, launch, closeIn } = setup([true, true, false])
  restoreToastFocus(region, 0, launch)
  expect(document.activeElement).toBe(closeIn(0))
  restoreToastFocus(region, 2, launch)
  expect(document.activeElement).toBe(closeIn(1))
  restoreToastFocus(region, 9, launch)
  expect(document.activeElement).toBe(closeIn(0))
})

it('returns to the previous control without closeable toasts and never leaves a control the user chose', () => {
  const { region, launch, field } = setup([false])
  restoreToastFocus(region, 0, launch)
  expect(document.activeElement).toBe(launch)
  field.focus()
  restoreToastFocus(region, 0, launch)
  expect(document.activeElement).toBe(field)
})
