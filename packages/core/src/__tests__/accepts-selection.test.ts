// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { acceptsSelection } from '../index.js'

afterEach(() => document.body.replaceChildren())

function click(markup: 'a' | 'button', init: MouseEventInit = {}, disabled = false) {
  const element = document.createElement(markup)
  if (element instanceof HTMLAnchorElement) element.href = '#courses'
  document.body.append(element)
  let accepted: boolean | undefined
  element.addEventListener('click', e => { accepted = acceptsSelection(e, disabled) })
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init })
  element.dispatchEvent(event)
  return { accepted, prevented: event.defaultPrevented }
}

it('accepts a plain click', () => {
  expect(click('a')).toEqual({ accepted: true, prevented: false })
  expect(click('button')).toEqual({ accepted: true, prevented: false })
})

it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }])(
  'leaves a link click with %o to the browser, which opens it elsewhere',
  init => {
    expect(click('a', init)).toEqual({ accepted: false, prevented: false })
    expect(click('button', init).accepted).toBe(true)
  },
)

it('stops a disabled item', () => {
  expect(click('a', {}, true)).toEqual({ accepted: false, prevented: true })
})
