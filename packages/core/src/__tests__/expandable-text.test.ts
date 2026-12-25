import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import { estimateTextOverflow, ExpandableTextController, truncateExpandableText } from '../expandable-text.js'
import type { ExpandableTextOptions } from '../expandable-text.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

function setup(options: ExpandableTextOptions) {
  const host = document.createElement('div')
  document.body.append(host)
  const controller = new ExpandableTextController(host, () => options)
  controller.connect()
  onTestFinished(() => controller.disconnect())
  return {
    host,
    content: host.querySelector<HTMLElement>('.expandable-text-content')!,
    toggle: host.querySelector<HTMLButtonElement>('.expandable-text-toggle')!,
  }
}

it('ExpandableText truncates Unicode/emoji/Ukrainian cleanly and estimates line overflow', () => {
  const emojiText = '🇺🇦 Привіт світе, це довгий текст для перевірки скорочення'
  const res = truncateExpandableText(emojiText, 24)
  expect(res.truncated).toBe(true)
  expect(res.text.endsWith('…')).toBe(true)
  expect(estimateTextOverflow('short', 3)).toBe(false)
  expect(estimateTextOverflow('a\nb\nc\nd', 3)).toBe(true)

  const host = document.createElement('div')
  document.body.append(host)
  const ctrl = new ExpandableTextController(host, () => ({ text: 'Line 1\nLine 2\nLine 3\nLine 4', lines: 2 }))
  ctrl.connect()
  expect(host.querySelector<HTMLElement>('.expandable-text-content')!.dataset.clamped).toBe('true')
  expect(host.querySelector<HTMLButtonElement>('.expandable-text-toggle')!.hidden).toBe(false)
  ctrl.disconnect()
})

it('never cuts a character of several parts, and prefers the end of a word', () => {
  const family = '👨‍👩‍👧'
  expect(truncateExpandableText(family.repeat(3), 2).text).toBe(`${family.repeat(2)}…`)
  expect(truncateExpandableText('й'.normalize('NFD').repeat(3), 2).text).toBe(`${'й'.normalize('NFD').repeat(2)}…`)
  expect(truncateExpandableText('перше друге третє', 13).text).toBe('перше друге…')
  expect(truncateExpandableText('exact', 5)).toEqual({ text: 'exact', truncated: false })
})

it('lets find-in-page open the hidden rest where the browser can do that', () => {
  const onExpandedChange = vi.fn()
  const { content, toggle } = setup({ text: 'alpha beta gamma delta', maxChars: 11, onExpandedChange })
  const rest = content.querySelector('.expandable-text-rest')!
  expect(rest.getAttribute('hidden')).toBe('until-found')
  expect(rest.textContent).toContain('gamma delta')
  rest.dispatchEvent(new Event('beforematch', { bubbles: true }))
  expect(onExpandedChange).toHaveBeenCalledWith(true)
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  expect(content.textContent).toBe('alpha beta gamma delta')
})

it('opens when the browser scrolls clipped lines to a match', () => {
  const { content, toggle } = setup({ text: 'a\nb\nc\nd', lines: 2 })
  content.scrollTop = 30
  content.dispatchEvent(new Event('scroll'))
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  expect(content.scrollTop).toBe(0)
})
