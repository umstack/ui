import { afterEach, describe, expect, it, vi } from 'vitest'
import { openToastRegion } from '../toast-region.js'

afterEach(() => document.body.replaceChildren())

function region() {
  const element = document.createElement('div')
  element.setAttribute('popover', 'manual')
  document.body.append(element)
  return element
}

/** jsdom has no popovers, so this gives one element the parts that the function uses. */
function withPopover(element: HTMLElement) {
  let open = false
  const show = vi.fn(() => { open = true })
  const hide = vi.fn(() => { open = false })
  Object.assign(element, { showPopover: show, hidePopover: hide, matches: () => open })
  return { show, hide }
}

describe('openToastRegion', () => {
  it('opens the region once and closes it on cleanup', () => {
    const element = region()
    const { show, hide } = withPopover(element)
    const close = openToastRegion(element)
    openToastRegion(element)
    expect(show).toHaveBeenCalledOnce()
    close()
    close()
    expect(hide).toHaveBeenCalledOnce()
    expect(element.getAttribute('popover')).toBe('manual')
  })

  it('does not close a region that has already left the page', () => {
    const element = region()
    const { hide } = withPopover(element)
    const close = openToastRegion(element)
    element.remove()
    close()
    expect(hide).not.toHaveBeenCalled()
  })

  it('leaves toasts visible and focusable where popovers cannot open', () => {
    const element = region()
    const button = element.appendChild(document.createElement('button'))
    openToastRegion(element)()
    expect(getComputedStyle(element).display).toBe('block')
    button.focus()
    expect(document.activeElement).toBe(button)
  })
})
