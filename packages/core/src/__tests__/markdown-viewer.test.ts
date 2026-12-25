import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import { MarkdownViewerController } from '../markdown-viewer.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

it('MarkdownViewer renders aligned tables, disables images when allowImages=false, and strips all XSS vectors', () => {
  const host = document.createElement('article')
  document.body.append(host)
  const ctrl = new MarkdownViewerController(host, () => ({
    content: [
      '| A | B |',
      '| :---: | ---: |',
      '| 1 | 2 |',
      '',
      '![Logo](/logo.png)',
      '[Click](java&#x09;script:alert(1))',
      '<iframe src="https://evil.test"></iframe>',
    ].join('\n'),
    allowImages: false,
  }))
  ctrl.connect()
  expect(host.querySelector('th[data-align="center"]')).not.toBeNull()
  expect(host.querySelector('td[data-align="right"]')).not.toBeNull()
  expect(host.querySelector('img')).toBeNull()
  expect(host.querySelector('iframe')).toBeNull()
  expect(host.querySelector('a')).toBeNull()
  expect(host.textContent).toContain('Logo')
  ctrl.disconnect()
})

function setup(content: string) {
  const host = document.createElement('article')
  document.body.append(host)
  const ctrl = new MarkdownViewerController(host, () => ({ content }))
  ctrl.connect()
  onTestFinished(() => ctrl.disconnect())
  return host
}

it('opens a heading for a link in the page without giving the page an id from the text', () => {
  const host = setup('# location\n\n## Другий розділ\n\n[go](#другий-розділ) [away](#missing)')
  expect(host.querySelector('[id], [name]')).toBeNull()
  const [go, away] = host.querySelectorAll('a')
  const heading = host.querySelector<HTMLElement>('h2')!
  heading.scrollIntoView = vi.fn()
  const click = () => new MouseEvent('click', { bubbles: true, cancelable: true })
  expect(go!.dispatchEvent(click())).toBe(false)
  expect(document.activeElement).toBe(heading)
  // The page can have this place itself.
  expect(away!.dispatchEvent(click())).toBe(true)
})

it('copies the code of the used button and changes only that button', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  const host = setup('```\none\n```\n\n- item\n\n  ```js\n  two()\n  ```')
  const buttons = [...host.querySelectorAll<HTMLButtonElement>('.markdown-viewer-code-copy')]
  buttons[1]!.focus()
  buttons[1]!.click()
  await Promise.resolve()
  await Promise.resolve()
  expect(writeText).toHaveBeenCalledWith('two()')
  expect([...host.querySelectorAll('.markdown-viewer-code-copy')]).toEqual(buttons)
  expect(buttons.map(button => button.textContent)).toEqual(['Copy code', 'Copied'])
  expect(document.activeElement).toBe(buttons[1])
  expect(host.querySelector('[role="status"]')!.textContent).toBe('Copied')
})
