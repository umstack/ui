import { describe, expect, it } from 'vitest'
import { applyMarkdownAction, MarkdownEditorState, renderMarkdownToSafeHtml } from '../markdown-editor.js'

describe('renderMarkdownToSafeHtml', () => {
  it('renders headings, emphasis, lists, task lists, quotes, code blocks, and safe links', () => {
    const md = [
      '# Програма курсу',
      '',
      'Текст із **жирним**, *курсивом*, `кодом` та [посиланням](https://umstack.dev).',
      '',
      '> Цитата викладача',
      '',
      '- [x] Завершено',
      '- [ ] У роботі',
      '',
      '1. Перший',
      '2. Другий',
      '',
      '```ts',
      'const x = 1 < 2',
      '```',
    ].join('\n')

    const html = renderMarkdownToSafeHtml(md)
    expect(html).toContain('<h1>Програма курсу</h1>')
    expect(html).toContain('<strong>жирним</strong>')
    expect(html).toContain('<em>курсивом</em>')
    expect(html).toContain('<code>кодом</code>')
    expect(html).toContain('<a href="https://umstack.dev" rel="noopener noreferrer">посиланням</a>')
    expect(html).toContain('<blockquote><p>Цитата викладача</p></blockquote>')
    expect(html).toContain('data-task="done"')
    expect(html).toContain('data-task="open"')
    expect(html).toContain('<ol><li>Перший</li><li>Другий</li></ol>')
    expect(html).toContain('<pre><code data-language="ts">const x = 1 &lt; 2</code></pre>')
  })

  it('escapes raw HTML tags and neutralizes unsafe link protocols', () => {
    const md = '<script>alert(1)</script> <img src=x onerror=alert(2)> [click](javascript:alert(3))'
    const html = renderMarkdownToSafeHtml(md)
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('javascript:')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('click')
  })

  it('handles empty input and large documents', () => {
    expect(renderMarkdownToSafeHtml('')).toBe('')
    expect(renderMarkdownToSafeHtml('   \n  ')).toBe('')
    const many = Array.from({ length: 100 }, (_, i) => `- Пункт ${i + 1}`).join('\n')
    expect(renderMarkdownToSafeHtml(many).match(/<li>/g)?.length).toBe(100)
  })
})

describe('applyMarkdownAction & MarkdownEditorState', () => {
  it('wraps selection for bold/italic/code/link and prefixes lines for lists/quotes/headings', () => {
    expect(applyMarkdownAction('hello world', 6, 11, 'bold')).toEqual({
      value: 'hello **world**',
      selectionStart: 8,
      selectionEnd: 13,
    })
    expect(applyMarkdownAction('one\ntwo', 0, 7, 'orderedList').value).toBe('1. one\n2. two')
    expect(applyMarkdownAction('', 0, 0, 'link').value).toBe('[link text](https://example.com)')
  })

  it('manages write/preview/split modes, disables toolbar in preview, and validates required', () => {
    const state = new MarkdownEditorState('md-1', { required: true, defaultMode: 'split' })
    expect(state.view.showWrite).toBe(true)
    expect(state.view.showPreview).toBe(true)

    expect(state.changeMode('preview')).toBe('preview')
    expect(state.view.showWrite).toBe(false)
    expect(state.view.tools.every(tool => tool.disabled)).toBe(true)

    state.markTouched()
    expect(state.view.error).not.toBe('')
    state.changeMode('write')
    state.input('Привіт')
    expect(state.view.error).toBe('')
  })
})
