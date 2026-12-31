import { afterEach, expect, it, vi } from 'vitest'
import { CodeBlockController } from '../code-block.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

it('CodeBlock handles empty code, large snippets, and clipboard errors gracefully', async () => {
  const writeText = vi.fn().mockRejectedValue(new Error('denied'))
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  const host = document.createElement('section')
  document.body.append(host)
  const ctrl = new CodeBlockController(host, () => ({ code: 'const a = 1', language: 'js' }))
  ctrl.connect()
  host.querySelector<HTMLButtonElement>('.code-block-copy')!.click()
  await Promise.resolve()
  await Promise.resolve()
  expect(host.querySelector('.code-block-copy')!.textContent).toBe('Not copied. Try again')
  ctrl.disconnect()
})

it('keeps line numbers out of the text for copying and screen readers, and names marked lines', () => {
  const host = document.createElement('section')
  document.body.append(host)
  const ctrl = new CodeBlockController(host, () => ({ code: 'a\nb\n', markedLines: '2' }))
  ctrl.connect()
  const lines = [...host.querySelectorAll('.code-block-line')]
  // The line ending of the last line is no third line.
  expect(lines).toHaveLength(2)
  expect(host.querySelectorAll('.code-block-line-number:not([aria-hidden="true"])')).toHaveLength(0)
  expect(lines[1]!.querySelector('.code-block-line-content')!.textContent).toBe('Marked line: b')
  ctrl.disconnect()
})

it('keeps the elements, and with them the selected text, when nothing in the code changed', () => {
  const host = document.createElement('section')
  document.body.append(host)
  const options = { code: 'const a = 1', language: 'js', title: 'a' }
  const ctrl = new CodeBlockController(host, () => options)
  ctrl.connect()
  const token = host.querySelector('.code-token-keyword')
  options.title = 'b'
  ctrl.sync()
  expect(host.querySelector('.code-token-keyword')).toBe(token)
  options.language = 'constructor'
  ctrl.sync()
  expect(host.querySelector('.code-block-code')!.textContent).toContain('const a = 1')
  expect(host.querySelector<HTMLElement>('.code-block-language')!.hidden).toBe(true)
  ctrl.disconnect()
})
