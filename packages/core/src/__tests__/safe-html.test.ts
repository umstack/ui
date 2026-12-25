import { afterEach, expect, it, vi } from 'vitest'
import { MarkdownEditorState, renderMarkdownToSafeHtml, syncMarkdownEditor } from '../markdown-editor.js'
import { writeSafeHtml } from '../safe-html.js'
import { sanitizeRichTextHtml } from '../text-editor-html.js'
import { syncTextEditor, TextEditorState } from '../text-editor.js'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

const MARKDOWN = [
  '# A & B', '**x** ~~y~~ `<i>&lt;</i>` [z](/a?b=1&c="2")', '', '> q', '> r', '', '---', '',
  '3. one', '   - [x] done', '   - [ ] open', '', '```c++', '<b onclick="x">', '&amp;', '```',
].join('\n')
const RICH = '<p>a &amp; &lt;b&gt;<br><strong>c <em>d</em></strong></p><ul><li>e<ol><li><a href="https://a.test/?x=1&amp;y=2">f</a></li></ol></li></ul><blockquote><p></p></blockquote>'

it.each([renderMarkdownToSafeHtml(MARKDOWN), sanitizeRichTextHtml(RICH)])('builds the nodes that an HTML parser makes: %s', html => {
  const built = document.createElement('div')
  built.append('old')
  writeSafeHtml(built, html)
  const parsed = document.createElement('div')
  parsed.innerHTML = html
  expect(built.innerHTML).toBe(parsed.innerHTML)
  expect(built.isEqualNode(parsed)).toBe(true)
})

it('creates only known elements and attributes', () => {
  const element = document.createElement('div')
  writeSafeHtml(element, '<p onclick="x" class="markdown-editor-empty">a<script>b</script><img src="x" onerror="y"></p>')
  expect(element.innerHTML).toBe('<p class="markdown-editor-empty">ab</p>')
})

it('writes the text and the preview where Trusted Types refuse HTML strings', () => {
  document.body.innerHTML = '<div><div class="text-editor-surface" contenteditable="true"></div></div><div><div class="markdown-editor-preview-content"></div></div>'
  const [text, markdown] = [...document.body.children] as HTMLElement[]
  vi.spyOn(Element.prototype, 'innerHTML', 'set').mockImplementation(() => {
    throw new TypeError("This document requires 'TrustedHTML' assignment.")
  })
  const textState = new TextEditorState('t', { defaultValue: '<p>Перший</p>' })
  syncTextEditor(text!, textState.view, textState)
  expect(text!.textContent).toBe('Перший')
  const markdownState = new MarkdownEditorState('m', { defaultValue: '**Другий**', defaultMode: 'split' })
  syncMarkdownEditor(markdown!, markdownState.view, markdownState)
  expect(markdown!.querySelector('strong')!.textContent).toBe('Другий')
})
