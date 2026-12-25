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

describe('Markdown while it is being typed', () => {
  // The preview renders after every key, so every unfinished line must end too.
  it.each([
    ['# ', '<h1></h1>'],
    ['## \nтекст', '<h2></h2><p>текст</p>'],
    ['```c++\nint a;', '<pre><code data-language="c++">int a;</code></pre>'],
    ['```js title="a b"\nx\n```', '<pre><code data-language="js">x</code></pre>'],
    ['```inline``` text', '<p><code>inline</code> text</p>'],
    ['-', '<ul><li></li></ul>'],
    ['1.', '<ol><li></li></ol>'],
    ['>', '<blockquote></blockquote>'],
    ['#тег', '<p>#тег</p>'],
    ['**', '<p>**</p>'],
    ['[a](', '<p>[a](</p>'],
  ])('renders %j', (markdown, html) => {
    expect(renderMarkdownToSafeHtml(markdown)).toBe(html)
  })

  it('leaves marks inside words and addresses alone, also in Ukrainian', () => {
    expect(renderMarkdownToSafeHtml('назва_файлу_курсу та file_name_x')).toBe('<p>назва_файлу_курсу та file_name_x</p>')
    expect(renderMarkdownToSafeHtml('[a](https://x.dev/__init__/*b*?q="1)'))
      .toBe('<p><a href="https://x.dev/__init__/*b*?q=&quot;1" rel="noopener noreferrer">a</a></p>')
    expect(renderMarkdownToSafeHtml('[вікі](https://uk.wikipedia.org/wiki/Київ_(місто))')).toContain('Київ_(місто)" rel')
    expect(renderMarkdownToSafeHtml('2 * 3 * 4, \\*не курсив\\*, ***обидва***')).toBe('<p>2 * 3 * 4, *не курсив*, <strong><em>обидва</em></strong></p>')
  })

  it('nests lists, keeps their numbers, and gives tasks a real state', () => {
    expect(renderMarkdownToSafeHtml('- a\n  - b\n    1. c\n- d')).toBe('<ul><li>a<ul><li>b<ol><li>c</li></ol></li></ul></li><li>d</li></ul>')
    expect(renderMarkdownToSafeHtml('3. три\n\n4) чотири\nдалі')).toBe('<ol start="3"><li>три</li><li>чотири<br>далі</li></ol>')
    const host = document.createElement('div')
    host.innerHTML = renderMarkdownToSafeHtml('- [x] Готово\n- [ ] Ні')
    expect([...host.querySelectorAll('input')].map(box => [box.labels![0]!.textContent!.trim(), box.checked, box.disabled]))
      .toEqual([['Готово', true, true], ['Ні', false, true]])
  })

  it.each([
    ['brackets', '['.repeat(40_000)],
    ['links that never close', '[a]('.repeat(20_000)],
    ['stars', '* a **b _c '.repeat(10_000)],
    ['backticks', '` `` ``` '.repeat(10_000)],
    ['spaces', `\`\`\`${' '.repeat(100_000)}\``],
    ['nested items', Array.from({ length: 2000 }, (_, i) => `${' '.repeat(i)}- x`).join('\n')],
  ])('renders a hostile text of %s without blocking the page', (_, markdown) => {
    const started = performance.now()
    renderMarkdownToSafeHtml(markdown)
    expect(performance.now() - started).toBeLessThan(1500)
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

  it('takes a format back, and keeps lines and words whole', () => {
    expect(applyMarkdownAction('a **b** c', 4, 5, 'bold').value).toBe('a b c')
    expect(applyMarkdownAction('a **b** c', 2, 7, 'bold').value).toBe('a b c')
    expect(applyMarkdownAction('**b**', 2, 3, 'italic').value).toBe('***b***')
    expect(applyMarkdownAction('слово далі', 0, 6, 'bold')).toEqual({ value: '**слово** далі', selectionStart: 2, selectionEnd: 7 })
    expect(applyMarkdownAction('перший\nдругий', 3, 9, 'bulletList').value).toBe('- перший\n- другий')
    expect(applyMarkdownAction('- a\n- b', 0, 7, 'orderedList').value).toBe('1. a\n2. b')
    expect(applyMarkdownAction('- a\n- b', 0, 7, 'bulletList').value).toBe('a\nb')
    expect(applyMarkdownAction('x a\nb', 2, 5, 'code').value).toBe('x \n```\na\nb\n```')
    expect(applyMarkdownAction('', 0, 0, 'bold', { sampleText: 'текст', sampleLinkText: '' }).value).toBe('**текст**')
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
