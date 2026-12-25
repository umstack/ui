import { describe, expect, it } from 'vitest'
import {
  isRichTextEmpty,
  plainTextToRichTextHtml,
  richTextToPlainText,
  sanitizeEditorUrl,
  sanitizeRichTextHtml,
} from '../text-editor-html.js'
import { TextEditorState } from '../text-editor.js'

describe('text-editor HTML sanitizer', () => {
  it('strips scripts, styles, iframes, SVGs, event handlers, and inline styles while keeping safe formatting', () => {
    const malicious = `
      <div style="color:red" onclick="alert(1)" class="MsoNormal">
        <script>alert('xss')</script>
        <style>body{display:none}</style>
        <iframe src="https://evil.example"></iframe>
        <svg onload="alert(2)"><script>evil()</script></svg>
        <b onmouseover="steal()">Привіт, світе!</b> і <i>курсив</i>
      </div>
      <ul><li data-x="1">Пункт 1</li><li>Пункт 2</li></ul>
    `
    const clean = sanitizeRichTextHtml(malicious)
    expect(clean).not.toContain('<script')
    expect(clean).not.toContain('alert(')
    expect(clean).not.toContain('onclick')
    expect(clean).not.toContain('onmouseover')
    expect(clean).not.toContain('style=')
    expect(clean).not.toContain('<iframe')
    expect(clean).not.toContain('<svg')
    expect(clean).toContain('<strong>Привіт, світе!</strong>')
    expect(clean).toContain('<em>курсив</em>')
    expect(clean).toContain('<ul><li>Пункт 1</li><li>Пункт 2</li></ul>')
  })

  it('rejects javascript, vbscript, data, blob, protocol-relative, and entity-obfuscated URLs', () => {
    expect(sanitizeEditorUrl('javascript:alert(1)')).toBeUndefined()
    expect(sanitizeEditorUrl('  JaVa\tScRiPt:alert(1)')).toBeUndefined()
    expect(sanitizeEditorUrl('&#106;avascript:alert(1)')).toBeUndefined()
    expect(sanitizeEditorUrl('&#x6a;avascript:alert(1)')).toBeUndefined()
    expect(sanitizeEditorUrl('vbscript:msgbox(1)')).toBeUndefined()
    expect(sanitizeEditorUrl('data:text/html,<script>alert(1)</script>')).toBeUndefined()
    expect(sanitizeEditorUrl('//evil.example/phish')).toBeUndefined()
    expect(sanitizeEditorUrl('https://umstack.dev/docs')).toBe('https://umstack.dev/docs')
    expect(sanitizeEditorUrl('mailto:info@umstack.dev')).toBe('mailto:info@umstack.dev')
    expect(sanitizeEditorUrl('tel:+380441234567')).toBe('tel:+380441234567')
    expect(sanitizeEditorUrl('/courses/math')).toBe('/courses/math')
    expect(sanitizeEditorUrl('#section-1')).toBe('#section-1')
  })

  it('unwraps links with dangerous href while preserving visible link text', () => {
    const clean = sanitizeRichTextHtml('<p><a href="javascript:alert(1)">Натисни</a> та <a href="https://example.com">Безпечне</a></p>')
    expect(clean).toBe('<p>Натисни та <a href="https://example.com" rel="noopener noreferrer">Безпечне</a></p>')
  })

  it('preserves Ukrainian letters, apostrophes, and converts plain text paragraphs safely', () => {
    const text = "З'явилася об'ява для ґанок, єдність, їжак.\nДругий рядок.\n\nНовий абзац з <script>."
    const html = plainTextToRichTextHtml(text)
    expect(html).toBe("<p>З'явилася об'ява для ґанок, єдність, їжак.<br>Другий рядок.</p><p>Новий абзац з &lt;script&gt;.</p>")
    expect(richTextToPlainText(html)).toContain("З'явилася об'ява")
    expect(richTextToPlainText(html)).toContain('<script>')
  })

  it('treats blank markup as empty and handles large documents with many list items', () => {
    expect(isRichTextEmpty('')).toBe(true)
    expect(isRichTextEmpty('<p><br></p>')).toBe(true)
    expect(isRichTextEmpty('<p>   &nbsp; </p>')).toBe(true)
    expect(sanitizeRichTextHtml('<p>   </p>')).toBe('')

    const many = `<ul>${Array.from({ length: 120 }, (_, i) => `<li>Елемент ${i + 1}</li>`).join('')}</ul>`
    const clean = sanitizeRichTextHtml(many)
    expect(clean.match(/<li>/g)?.length).toBe(120)
  })
})

describe('TextEditorState', () => {
  it('supports undo/redo history, maxLength validation, and controlled value rejection', () => {
    const state = new TextEditorState('te-1', { defaultValue: '<p>Start</p>', required: true, maxLength: 10 })
    expect(state.view.value).toBe('<p>Start</p>')
    expect(state.view.characterCount).toBe(5)

    expect(state.commit('<p><strong>Start</strong> updated</p>')).toBe('<p><strong>Start</strong> updated</p>')
    state.markTouched()
    expect(state.view.error).toContain('10')

    expect(state.undo()).toBe('<p>Start</p>')
    expect(state.view.value).toBe('<p>Start</p>')
    expect(state.redo()).toBe('<p><strong>Start</strong> updated</p>')

    // Controlled mode does not mutate internal value when owner keeps value fixed
    const controlled = new TextEditorState('te-2', { value: '<p>Locked</p>' })
    expect(controlled.commit('<p>Changed</p>')).toBe('<p>Changed</p>')
    expect(controlled.view.value).toBe('<p>Locked</p>')
  })

  it('validates link dialog URLs and clears errors on update', () => {
    const state = new TextEditorState('te-3')
    state.openLinkDialog('javascript:alert(1)', 'Bad', false)
    expect(state.validateLinkUrl()).toBeUndefined()
    expect(state.view.linkDialog.error).not.toBe('')

    state.updateLinkFields('https://umstack.dev', 'Docs')
    expect(state.view.linkDialog.error).toBe('')
    expect(state.validateLinkUrl()).toBe('https://umstack.dev')
  })
})
