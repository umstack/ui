import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CodeBlockOptions } from '../src/code-block.js'
import type { ExpandableTextOptions } from '../src/expandable-text.js'
import type { FormulaViewerOptions } from '../src/formula-viewer.js'
import type { JsonViewerOptions } from '../src/json-viewer.js'
import type { LogViewerOptions } from '../src/log-viewer.js'
import type { MarkdownViewerOptions } from '../src/markdown-viewer.js'
import { renderWithoutBrowser } from './server-render.js'

export interface CodeAndTextProps {
  'json-viewer': JsonViewerOptions
  'log-viewer': LogViewerOptions
  'code-block': CodeBlockOptions
  'markdown-viewer': MarkdownViewerOptions
  'formula-viewer': FormulaViewerOptions
  'expandable-text': ExpandableTextOptions
}
export type CodeAndTextKind = keyof CodeAndTextProps

/** One of the six components, by its CSS class, with the props of that component. */
export interface CodeAndTextServerHarness {
  /** The framework gives other ids in the browser than on the server. */
  changesIds?: boolean
  renderToString: (kind: CodeAndTextKind, props: object) => string | Promise<string>
  /** Connects the component to the server markup in `container`. */
  hydrate: (container: HTMLElement, kind: CodeAndTextKind, props: object) => Promise<{
    flush: () => Promise<void>
    destroy: () => void | Promise<void>
  }>
}

interface ServerCase<Kind extends CodeAndTextKind> {
  props: CodeAndTextProps[Kind]
  /** Text that a reader without scripts and a search engine must get. */
  text: string[]
  /** Something that works only after the component connected. */
  use: { click: string; check: (root: HTMLElement) => void }
}

// Line endings of Windows, a zero character, an empty key, and quotes are what a parser changes in markup.
const cases: { [Kind in CodeAndTextKind]: ServerCase<Kind> } = {
  'json-viewer': {
    props: { value: { name: 'Київ "<b>&amp;', '': [1, null] }, label: 'Дані' },
    text: ['Київ \\"<b>&amp;', '{ 2 keys }', 'null'],
    use: { click: '[data-json-path="$"]', check: root => expect(root.querySelectorAll('.json-viewer-node')).toHaveLength(1) },
  },
  'log-viewer': {
    props: {
      entries: [{ level: 'warn', message: 'a <b>\r\nline\0', details: 'stack' }, { id: '2', level: 'info', message: 'Готово', source: 'api' }],
      defaultQuery: '', wrapLines: false,
    },
    text: ['a <b>', 'Готово', 'Warn (1)', '2 of 2'],
    use: { click: '.log-viewer-details-toggle', check: root => expect(root.querySelector('.log-viewer-details')!.textContent).toBe('stack') },
  },
  'code-block': {
    props: { code: '\nconst a = "<b>"\r\n  run()\n', language: 'ts', title: 'a.ts', markedLines: [2] },
    text: ['a.ts', 'const', '"<b>"', 'Marked line: '],
    use: { click: '.code-block-copy', check: root => expect(root.querySelector('.code-block-copy')!.textContent).toBe('Copied') },
  },
  'markdown-viewer': {
    props: {
      content: '# Звіт\n\nA & <b>\n\n- [x] done\n- [ ] not\n\n3. c\n\n| a | b |\n|:-:|--:|\n| 1 | 2 |\n\n![x](/y.png "t")\n\n```js\n\nlet a\n```\n\n[u](https://x.test)',
      openLinksInNewTab: true,
    },
    text: ['Звіт', 'A & <b>', 'opens in a new tab', 'let'],
    use: { click: '.markdown-viewer-code-copy', check: root => expect(root.querySelector('.markdown-viewer-code-copy')!.textContent).toBe('Copied') },
  },
  'formula-viewer': {
    props: { formula: '\\frac{a}{b} < \\begin{pmatrix} 1 & 2 \\end{pmatrix} + \\mathbb{R}', showSourceToggle: true, showCopyButton: true },
    text: ['ℝ', '\\frac{a}{b} <'],
    use: { click: '.formula-viewer-source-toggle', check: root => expect(root.querySelector<HTMLElement>('.formula-viewer-source')!.hidden).toBe(false) },
  },
  'expandable-text': {
    props: { text: 'Перше речення. Друге <b>речення</b> з кінцем.', maxChars: 20, label: 'Новина' },
    text: ['Перше речення.', 'Друге <b>речення</b> з кінцем.', 'Show more'],
    use: {
      click: '.expandable-text-toggle',
      check: root => {
        const content = root.querySelector('.expandable-text-content')!
        expect(content.textContent).toBe('Перше речення. Друге <b>речення</b> з кінцем.')
        expect(root.querySelector('.expandable-text-toggle')!.getAttribute('aria-controls')).toBe(content.id)
      },
    },
  },
}

/**
 * Markup without the comments that frameworks use to find their place. Hidden text may become findable, because
 * only the browser knows whether it can do that.
 */
function markup(root: Element, withoutIds = false): string {
  const copy = root.cloneNode(true) as Element
  const comments = document.createTreeWalker(copy, NodeFilter.SHOW_COMMENT)
  const found: Node[] = []
  while (comments.nextNode()) found.push(comments.currentNode)
  for (const comment of found) (comment as Comment).remove()
  if (withoutIds) {
    for (const element of copy.querySelectorAll('[id], [aria-controls]')) for (const name of ['id', 'aria-controls']) element.removeAttribute(name)
  }
  return copy.outerHTML.replaceAll('hidden="until-found"', 'hidden=""')
}

/** The content is text, so it must be there without scripts, and connecting must not change it. */
export function codeAndTextServerContract(adapter: string, harness: CodeAndTextServerHarness) {
  describe(`${adapter} code and text components on a server`, () => {
    afterEach(() => {
      document.body.replaceChildren()
      vi.restoreAllMocks()
    })

    it.each(Object.keys(cases) as CodeAndTextKind[])('puts the content of %s in the HTML and connects to it without a difference', async kind => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.resolve() }, configurable: true })
      const complaints = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')]
      const { props, text, use } = cases[kind]
      const container = document.createElement('div')
      container.innerHTML = await renderWithoutBrowser(() => harness.renderToString(kind, props))
      document.body.append(container)
      const root = container.querySelector<HTMLElement>(`.${kind}`)!
      for (const part of text) expect(root.textContent).toContain(part)
      const before = { markup: markup(root, harness.changesIds), elements: [...root.querySelectorAll('*')] }

      const view = await harness.hydrate(container, kind, props)
      await view.flush()
      expect(container.querySelector(`.${kind}`)).toBe(root)
      expect(markup(root, harness.changesIds)).toBe(before.markup)
      expect([...root.querySelectorAll('*')]).toEqual(before.elements)
      for (const spy of complaints) expect(spy.mock.calls).toEqual([])

      root.querySelector<HTMLElement>(use.click)!.click()
      await view.flush()
      use.check(root)
      await view.destroy()
    })
  })
}
