import { afterEach, describe, expect, it, vi } from 'vitest'
import { tabbableElements, trapFocus } from '../focus-trap.js'

afterEach(() => {
  document.body.replaceChildren()
})

function tab(shiftKey = false) {
  const target = document.activeElement ?? document.body
  const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true })
  target.dispatchEvent(event)
  return event
}

describe('tabbableElements', () => {
  it('filters disabled, hidden, inert, negative tabindex, and radio groups while preserving positive tabindex order', () => {
    const container = document.createElement('div')
    container.innerHTML = `
      <button id="b0">Zero</button>
      <button id="b-disabled" disabled>Disabled</button>
      <button id="b-hidden" hidden>Hidden</button>
      <div inert><button id="b-inert">Inert</button></div>
      <div style="display:none"><button id="b-none">Display None</button></div>
      <button id="b-neg" tabindex="-1">Neg</button>
      <button id="b-pos2" tabindex="2">Pos2</button>
      <button id="b-pos1" tabindex="1">Pos1</button>
      <input type="radio" name="grp" id="r1" />
      <input type="radio" name="grp" id="r2" checked />
      <details><summary id="sum">Sum</summary><button id="in-closed-details">Inside</button></details>
    `
    document.body.append(container)

    const ids = tabbableElements(container).map(el => el.id)
    expect(ids).toEqual(['b-pos1', 'b-pos2', 'b0', 'r2', 'sum'])
  })
})

describe('trapFocus', () => {
  it('focuses the first tabbable element, wraps Tab both ways, and restores focus on release', () => {
    const trigger = document.createElement('button')
    trigger.textContent = 'Open panel'
    const panel = document.createElement('div')
    const first = document.createElement('button')
    const last = document.createElement('button')
    panel.append(first, last)
    document.body.append(trigger, panel)

    trigger.focus()
    expect(document.activeElement).toBe(trigger)

    const release = trapFocus(panel)
    expect(document.activeElement).toBe(first)

    // Shift+Tab on first wraps to last
    const back = tab(true)
    expect(back.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(last)

    // Tab on last wraps to first
    const forward = tab(false)
    expect(forward.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(first)

    release()
    expect(document.activeElement).toBe(trigger)

    // Tab after release is no longer intercepted
    const after = tab(false)
    expect(after.defaultPrevented).toBe(false)
  })

  it('pulls stray outside focus back inside the container unless allowOutsideFocus is set', () => {
    const outside = document.createElement('button')
    const panel = document.createElement('div')
    const inside = document.createElement('button')
    panel.append(inside)
    document.body.append(outside, panel)

    const release = trapFocus(panel)
    expect(document.activeElement).toBe(inside)

    outside.focus()
    expect(document.activeElement).toBe(inside)

    release()
  })

  it('supports initialFocus selector/false, custom restoreFocus target, empty containers, and Escape callback', () => {
    const outside = document.createElement('button')
    const altRestore = document.createElement('button')
    const panel = document.createElement('div')
    const first = document.createElement('button')
    const preferred = document.createElement('input')
    preferred.dataset.initial = 'true'
    panel.append(first, preferred)
    document.body.append(outside, altRestore, panel)

    const onEscape = vi.fn()
    outside.focus()
    const release = trapFocus(panel, {
      initialFocus: '[data-initial]',
      restoreFocus: altRestore,
      onEscape,
    })
    expect(document.activeElement).toBe(preferred)

    preferred.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(onEscape).toHaveBeenCalledTimes(1)

    release()
    expect(document.activeElement).toBe(altRestore)

    // Empty container falls back to container with temporary tabindex=-1
    const empty = document.createElement('div')
    document.body.append(empty)
    const releaseEmpty = trapFocus(empty)
    expect(document.activeElement).toBe(empty)
    expect(empty.getAttribute('tabindex')).toBe('-1')
    const tabEmpty = tab(false)
    expect(tabEmpty.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(empty)
    releaseEmpty()
    expect(empty.hasAttribute('tabindex')).toBe(false)
  })

  it('stacks nested focus traps so only the topmost trap handles Tab and Escape', () => {
    const trigger = document.createElement('button')
    const outer = document.createElement('div')
    const outerBtn = document.createElement('button')
    outer.append(outerBtn)
    const inner = document.createElement('div')
    const innerFirst = document.createElement('button')
    const innerLast = document.createElement('button')
    inner.append(innerFirst, innerLast)
    document.body.append(trigger, outer, inner)

    const outerEscape = vi.fn()
    const innerEscape = vi.fn()

    trigger.focus()
    const releaseOuter = trapFocus(outer, { onEscape: outerEscape })
    expect(document.activeElement).toBe(outerBtn)

    const releaseInner = trapFocus(inner, { onEscape: innerEscape })
    expect(document.activeElement).toBe(innerFirst)

    // Escape hits only inner trap
    innerFirst.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(innerEscape).toHaveBeenCalledTimes(1)
    expect(outerEscape).not.toHaveBeenCalled()

    // Tab wraps within inner
    tab(true)
    expect(document.activeElement).toBe(innerLast)

    // Releasing inner restores focus to outerBtn and hands control back to outer trap
    releaseInner()
    expect(document.activeElement).toBe(outerBtn)

    outerBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(outerEscape).toHaveBeenCalledTimes(1)

    releaseOuter()
    expect(document.activeElement).toBe(trigger)
  })
})
