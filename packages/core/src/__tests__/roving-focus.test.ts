import { afterEach, describe, expect, it, vi } from 'vitest'
import { observeRovingFocus, rovingFocusNextIndex } from '../roving-focus.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

function keydown(target: HTMLElement, key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

function createButtons(labels: string[], disabledIndices: number[] = []) {
  const root = document.createElement('div')
  const buttons = labels.map((label, index) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    if (disabledIndices.includes(index)) button.disabled = true
    root.append(button)
    return button
  })
  document.body.append(root)
  return { root, buttons }
}

describe('rovingFocusNextIndex', () => {
  it('handles empty, single, disabled skipping, wrapping, and clamping', () => {
    expect(rovingFocusNextIndex(0, 0, 1, () => false)).toBe(-1)
    expect(rovingFocusNextIndex(1, 0, 1, () => true)).toBe(-1)
    expect(rovingFocusNextIndex(4, 0, 1, i => i === 1)).toBe(2)
    expect(rovingFocusNextIndex(4, 3, 1, () => false, true)).toBe(0)
    expect(rovingFocusNextIndex(4, 3, 1, () => false, false)).toBe(-1)
    expect(rovingFocusNextIndex(4, 0, -1, () => false, true)).toBe(3)
    expect(rovingFocusNextIndex(4, 0, -1, () => false, false)).toBe(-1)
  })
})

describe('rovingFocusNextIndex in a grid', () => {
  it('stays in its column over a short last row and over disabled cells', () => {
    // 0 1 2 3 / 4 5 6 7 / 8 9
    const enabled = () => false
    expect(rovingFocusNextIndex(10, 6, 4, enabled)).toBe(2)
    expect(rovingFocusNextIndex(10, 2, -4, enabled)).toBe(6)
    expect(rovingFocusNextIndex(10, 1, -4, enabled)).toBe(9)
    expect(rovingFocusNextIndex(10, 1, 4, index => index === 5)).toBe(9)
    expect(rovingFocusNextIndex(10, 6, 4, enabled, false)).toBe(-1)
  })
})

describe('observeRovingFocus', () => {
  it('starts at the selected item and gives every tabindex back on dispose', () => {
    const { root, buttons } = createButtons(['Day', 'Week', 'Month'])
    buttons[1]!.setAttribute('aria-selected', 'true')
    buttons[2]!.tabIndex = 0
    buttons[2]!.setAttribute('tabindex', '5')
    const stop = observeRovingFocus(root)
    expect(buttons.map(b => b.getAttribute('tabindex'))).toEqual(['-1', '0', '-1'])
    stop()
    expect(buttons.map(b => b.getAttribute('tabindex'))).toEqual([null, null, '5'])
  })

  it('skips items hidden by CSS or by a disabled fieldset', () => {
    const { root, buttons } = createButtons(['One', 'Two', 'Three', 'Four'])
    buttons[1]!.style.display = 'none'
    const fieldset = document.createElement('fieldset')
    fieldset.disabled = true
    buttons[2]!.before(fieldset)
    fieldset.append(buttons[2]!)
    const stop = observeRovingFocus(root)
    buttons[0]!.focus()
    keydown(buttons[0]!, 'ArrowRight')
    expect(document.activeElement).toBe(buttons[3])
    stop()
  })

  it('reports a tab stop that moves because its item went away, without taking focus from elsewhere', async () => {
    const onActiveChange = vi.fn()
    const { root, buttons } = createButtons(['A', 'B'])
    const outside = document.createElement('button')
    document.body.append(outside)
    const stop = observeRovingFocus(root, { onActiveChange })
    buttons[0]!.focus()
    outside.focus()
    buttons[0]!.remove()
    await Promise.resolve()
    expect(onActiveChange).toHaveBeenCalledExactlyOnceWith(buttons[1], 0)
    expect(document.activeElement).toBe(outside)
    stop()
  })

  it('maintains a single Tab stop and navigates both axes while skipping disabled items', () => {
    const onActiveChange = vi.fn()
    const { root, buttons } = createButtons(['Bold', 'Italic', 'Underline', 'Code'], [1])
    buttons[2]!.setAttribute('aria-disabled', 'true')

    const stop = observeRovingFocus(root, { orientation: 'both', onActiveChange })

    expect(buttons.map(b => b.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1'])

    buttons[0]!.focus()
    keydown(buttons[0]!, 'ArrowRight')
    expect(document.activeElement).toBe(buttons[3])
    expect(buttons.map(b => b.getAttribute('tabindex'))).toEqual(['-1', '-1', '-1', '0'])
    expect(onActiveChange).toHaveBeenLastCalledWith(buttons[3], 3)

    // Wraps on ArrowDown back to 0
    keydown(buttons[3]!, 'ArrowDown')
    expect(document.activeElement).toBe(buttons[0])

    // End and Home
    keydown(buttons[0]!, 'End')
    expect(document.activeElement).toBe(buttons[3])
    keydown(buttons[3]!, 'Home')
    expect(document.activeElement).toBe(buttons[0])

    stop()
  })

  it('respects horizontal-only and vertical-only orientations and loop=false', () => {
    const { root, buttons } = createButtons(['One', 'Two', 'Three'])
    const stop = observeRovingFocus(root, { orientation: 'horizontal', loop: false })

    buttons[0]!.focus()
    const down = keydown(buttons[0]!, 'ArrowDown')
    expect(down.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(buttons[0])

    const leftAtStart = keydown(buttons[0]!, 'ArrowLeft')
    expect(leftAtStart.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(buttons[0])

    keydown(buttons[0]!, 'ArrowRight')
    expect(document.activeElement).toBe(buttons[1])
    stop()
  })

  it('supports 2D grid navigation with columns option', () => {
    const { root, buttons } = createButtons(['0', '1', '2', '3', '4', '5'])
    const stop = observeRovingFocus(root, { orientation: 'both', columns: 3, loop: false })

    buttons[0]!.focus()
    keydown(buttons[0]!, 'ArrowDown')
    expect(document.activeElement).toBe(buttons[3])

    keydown(buttons[3]!, 'ArrowRight')
    expect(document.activeElement).toBe(buttons[4])

    keydown(buttons[4]!, 'ArrowUp')
    expect(document.activeElement).toBe(buttons[1])

    stop()
  })

  it('reverses horizontal arrows in RTL containers', () => {
    const { root, buttons } = createButtons(['Перший', 'Другий', 'Третій'])
    root.dir = 'rtl'
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ direction: 'rtl' } as CSSStyleDeclaration)

    const stop = observeRovingFocus(root, { orientation: 'horizontal' })
    buttons[0]!.focus()

    keydown(buttons[0]!, 'ArrowLeft')
    expect(document.activeElement).toBe(buttons[1])

    keydown(buttons[1]!, 'ArrowRight')
    expect(document.activeElement).toBe(buttons[0])

    stop()
  })

  it('re-assigns the tab stop when the active item is disabled or removed dynamically', async () => {
    const { root, buttons } = createButtons(['A', 'B', 'C'])
    const stop = observeRovingFocus(root)

    buttons[1]!.focus()
    expect(buttons[1]!.getAttribute('tabindex')).toBe('0')

    buttons[1]!.disabled = true
    await Promise.resolve()

    expect(buttons[1]!.getAttribute('tabindex')).toBe('-1')
    expect(buttons[2]!.getAttribute('tabindex')).toBe('0')
    expect(document.activeElement).toBe(buttons[2])

    buttons[2]!.remove()
    await Promise.resolve()
    expect(buttons[0]!.getAttribute('tabindex')).toBe('0')

    stop()
  })

  it('isolates nested roving groups and cleans up listeners on dispose', () => {
    const outer = document.createElement('div')
    const outerA = document.createElement('button')
    const outerB = document.createElement('button')
    const inner = document.createElement('div')
    const innerA = document.createElement('button')
    const innerB = document.createElement('button')
    inner.append(innerA, innerB)
    outer.append(outerA, inner, outerB)
    document.body.append(outer)

    const stopOuter = observeRovingFocus(outer)
    const stopInner = observeRovingFocus(inner)

    expect(outerA.getAttribute('tabindex')).toBe('0')
    expect(outerB.getAttribute('tabindex')).toBe('-1')
    expect(innerA.getAttribute('tabindex')).toBe('0')
    expect(innerB.getAttribute('tabindex')).toBe('-1')

    outerA.focus()
    keydown(outerA, 'ArrowRight')
    expect(document.activeElement).toBe(outerB)

    stopOuter()
    stopInner()

    const after = keydown(outerB, 'ArrowLeft')
    expect(after.defaultPrevented).toBe(false)
    expect(outer.hasAttribute('data-um-roving-root')).toBe(false)
  })
})
