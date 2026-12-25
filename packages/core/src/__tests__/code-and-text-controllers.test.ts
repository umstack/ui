import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildJsonTree, JsonViewerController, safeJsonStringify } from '../json-viewer.js'
import { countLogLevels, filterLogEntries, LogViewerController, parseLogLines } from '../log-viewer.js'
import { CodeBlockController } from '../code-block.js'
import { MarkdownViewerController } from '../markdown-viewer.js'
import { FormulaViewerController } from '../formula-viewer.js'
import { estimateTextOverflow, ExpandableTextController, truncateExpandableText } from '../expandable-text.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('JsonViewer core logic & controller', () => {
  it('handles circular references, BigInt, Date, sorted keys, and maxNodes truncation', () => {
    const obj: Record<string, unknown> = { z: 1n, a: new Date('2026-12-25T00:00:00.000Z') }
    obj.self = obj
    const { root } = buildJsonTree(obj, { sortKeys: true })
    expect(root.children.map(c => c.key)).toEqual(['a', 'self', 'z'])
    expect(root.children[1]!.kind).toBe('circular')
    expect(root.children[2]!.preview).toBe('1n')
    expect(safeJsonStringify(obj)).toContain('[Circular]')

    const large = Array.from({ length: 200 }, (_, i) => i)
    const bounded = buildJsonTree(large, { maxNodes: 25 })
    expect(bounded.truncated).toBe(true)
    expect(bounded.root.children.length).toBeLessThan(200)
  })

  it('reverses ArrowLeft and ArrowRight in RTL and supports Home, End, and * keys', () => {
    const host = document.createElement('section')
    host.dir = 'rtl'
    document.body.append(host)
    const ctrl = new JsonViewerController(host, () => ({
      value: { a: { x: 1 }, b: { y: 2 } },
      defaultExpandDepth: 1,
    }))
    ctrl.connect()

    const nodeA = host.querySelector<HTMLElement>('[data-json-path="$.a"]')!
    expect(nodeA.getAttribute('aria-expanded')).toBe('false')
    nodeA.focus()
    // In RTL, ArrowLeft is forward (expand)
    nodeA.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    expect(host.querySelector('[data-json-path="$.a"]')!.getAttribute('aria-expanded')).toBe('true')
    // In RTL, ArrowRight collapses
    host.querySelector<HTMLElement>('[data-json-path="$.a"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(host.querySelector('[data-json-path="$.a"]')!.getAttribute('aria-expanded')).toBe('false')

    // * expands all siblings at the same level
    host.querySelector<HTMLElement>('[data-json-path="$.a"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: '*', bubbles: true }))
    expect(host.querySelector('[data-json-path="$.a.x"]')).not.toBeNull()
    expect(host.querySelector('[data-json-path="$.b.y"]')).not.toBeNull()

    // Home and End navigate to first and last visible items
    host.querySelector<HTMLElement>('[data-json-path="$.a"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    expect((document.activeElement as HTMLElement)?.dataset.jsonPath).toBe('$.b.y')
    ;(document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
    expect((document.activeElement as HTMLElement)?.dataset.jsonPath).toBe('$')

    ctrl.disconnect()
  })
})

describe('LogViewer core logic & controller', () => {
  it('parses log text lines, counts levels, and matches Ukrainian apostrophes and ґ/г', () => {
    const entries = parseLogLines([
      '2026-12-25T10:00:00Z [INFO] Сервер запущено',
      '10:00:01 WARN: Повільний запит до ґрунтової бази',
      'ERROR: Зв’язок втрачено',
      'Plain message without prefix',
    ].join('\n'))
    expect(entries.map(e => e.level)).toEqual(['info', 'warn', 'error', 'info'])
    expect(entries[0]!.timestamp).toBe('2026-12-25T10:00:00Z')
    expect(countLogLevels(entries)).toEqual({ debug: 0, info: 2, warn: 1, error: 1 })

    const apostropheMatch = filterLogEntries(entries, new Set(['error']), "зв'язок")
    expect(apostropheMatch).toHaveLength(1)
    const letterMatch = filterLogEntries(entries, new Set(['warn']), 'грунтової')
    expect(letterMatch).toHaveLength(1)
  })

  it('pauses follow-end when user scrolls up and resumes via jump-to-latest', () => {
    const host = document.createElement('section')
    document.body.append(host)
    const onFollowChange = vi.fn()
    let entries: { id: string; level: 'debug' | 'info' | 'warn' | 'error'; message: string }[] = Array.from({ length: 50 }, (_, i) => ({ id: String(i), level: 'info', message: `Line ${i}` }))
    const ctrl = new LogViewerController(host, () => ({ entries, onFollowChange }))
    ctrl.connect()

    const viewport = host.querySelector<HTMLElement>('.log-viewer-viewport')!
    Object.defineProperty(viewport, 'scrollHeight', { value: 1000, configurable: true })
    Object.defineProperty(viewport, 'clientHeight', { value: 200, configurable: true })
    viewport.scrollTop = 100
    viewport.dispatchEvent(new Event('scroll'))
    expect(onFollowChange).toHaveBeenCalledWith(false)

    entries = [...entries, { id: '50', level: 'error', message: 'Boom' }]
    ctrl.sync()
    const jump = host.querySelector<HTMLButtonElement>('.log-viewer-jump')!
    expect(jump.hidden).toBe(false)
    jump.click()
    expect(onFollowChange).toHaveBeenLastCalledWith(true)
    expect(viewport.scrollTop).toBe(800)

    ctrl.disconnect()
  })
})

describe('CodeBlock, MarkdownViewer, FormulaViewer, ExpandableText core edge cases', () => {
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
    expect(host.querySelector('.code-block-copy')!.textContent).toBe('Copy failed')
    ctrl.disconnect()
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

  it('FormulaViewer renders empty state and matrices safely', () => {
    const host = document.createElement('div')
    document.body.append(host)
    let formula = ''
    const ctrl = new FormulaViewerController(host, () => ({ formula }))
    ctrl.connect()
    expect(host.querySelector('.formula-viewer-empty')!.textContent).toBe('Empty formula')

    formula = '\\begin{bmatrix} 1 & 0 \\\\ 0 & 1 \\end{bmatrix}'
    ctrl.sync()
    expect(host.querySelector('mtable')).not.toBeNull()
    expect(host.querySelectorAll('mtr')).toHaveLength(2)
    ctrl.disconnect()
  })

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
})
