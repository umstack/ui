import { flushSync, mount, unmount } from 'svelte'
import { expect, it, vi } from 'vitest'
import Button from '../src/Button.svelte'

it('runs an authored pointerdown handler alongside its own', () => {
  const onpointerdown = vi.fn()
  const component = mount(Button, { target: document.body, props: { onpointerdown, class: 'wide', id: 'save' } })
  flushSync()
  const button = document.querySelector<HTMLButtonElement>('#save')!
  expect(button.className).toBe('btn wide')
  button.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
  expect(onpointerdown).toHaveBeenCalledOnce()
  unmount(component)
})
