import { afterEach, describe, expect, it, vi } from 'vitest'
import { controlledDismiss } from '../controlled-dismiss.js'

afterEach(() => {
  document.body.replaceChildren()
})

describe('controlledDismiss', () => {
  it('requests close on outside pointerdown and Escape while active, and ignores inside elements or prevented Escape', () => {
    const trigger = document.createElement('button')
    const panel = document.createElement('div')
    const child = document.createElement('span')
    panel.append(child)
    const outside = document.createElement('div')
    document.body.append(trigger, panel, outside)

    const requestClose = vi.fn()
    const dismiss = controlledDismiss(() => [panel, trigger], requestClose)

    // Inactive before activation.
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(requestClose).not.toHaveBeenCalled()

    dismiss(true)
    // Idempotent re-activation does not double-subscribe.
    dismiss(true)

    trigger.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    child.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(requestClose).not.toHaveBeenCalled()

    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(requestClose).toHaveBeenCalledTimes(1)

    const prevented = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    prevented.preventDefault()
    child.dispatchEvent(prevented)
    expect(requestClose).toHaveBeenCalledTimes(1)

    child.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(requestClose).toHaveBeenCalledTimes(2)

    dismiss(false)
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(requestClose).toHaveBeenCalledTimes(2)
  })
})
