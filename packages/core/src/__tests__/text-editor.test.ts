import { describe, expect, it } from 'vitest'
import {
  isRichTextEmpty,
  plainTextToRichTextHtml,
  richTextToPlainText,
  sanitizeEditorUrl,
  sanitizeRichTextHtml,
} from '../text-editor-html.js'
import { connectTextEditor, syncTextEditor, TextEditorState } from '../text-editor.js'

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

describe('pasted and stored documents', () => {
  it('reads bold from Google Docs, whose wrapper is a <b> that is not bold', () => {
    expect(sanitizeRichTextHtml(
      '<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-1"><p dir="ltr" style="line-height:1.38"><span style="font-size:11pt;font-weight:400">Звичайний </span><span style="font-weight:700">жирний</span></p><br><ul><li dir="ltr"><p role="presentation"><span style="font-style:italic">Пункт</span></p></li><ul><li><p>Вкладений</p></li></ul></ul></b>',
    )).toBe('<p>Звичайний <strong>жирний</strong></p><p><br></p><ul><li><em>Пункт</em><ul><li>Вкладений</li></ul></li></ul>')
  })

  it('turns the paragraphs that Word writes for list items into nested lists', () => {
    const item = (level: number, marker: string, text: string) =>
      `<p class=MsoListParagraphCxSpMiddle style='text-indent:-18.0pt;mso-list:l0 level${level} lfo1'><![if !supportLists]><span style='font-family:Symbol'><span style='mso-list:Ignore'>${marker}<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp; </span></span></span><![endif]>${text}<o:p></o:p></p>\n`
    expect(sanitizeRichTextHtml(
      `<html xmlns:o="urn:schemas-microsoft-com:office:office"><head><style><!-- p.MsoNormal {margin:0} --></style></head><body><!--StartFragment--><p class=MsoNormal>Перший\nрядок</p>\n${item(1, '1.', 'Один')}${item(2, '·', 'Вкладений')}${item(1, '2.', 'Два')}<!--EndFragment--></body></html>`,
    )).toBe('<p>Перший рядок</p><ol><li>Один<ul><li>Вкладений</li></ul></li><li>Два</li></ol>')
  })

  it('keeps the text of a table, headings and quotes readable', () => {
    expect(sanitizeRichTextHtml('<h2>Розклад</h2><table><tr><td>Пн</td><td>10:00</td></tr><tr><td>Вт</td><td>12:00</td></tr></table><blockquote>Цитата</blockquote>'))
      .toBe('<p><strong>Розклад</strong></p><p>Пн 10:00</p><p>Вт 12:00</p><blockquote><p>Цитата</p></blockquote>')
    expect(sanitizeRichTextHtml('2 < 3 &laquo;так&raquo;')).toBe('<p>2 &lt; 3 «так»</p>')
    expect(sanitizeRichTextHtml('<ul><li><p>a</p><p>b</p></li><li></li><li>c</li></ul>')).toBe('<ul><li>a<br>b</li><li><br></li><li>c</li></ul>')
  })

  it.each([
    ['an attribute that holds a tag end', '<p title="a>b<img src=x onerror=alert(1)>">ok</p>'],
    ['a script that holds a script', '<p>ok</p><script><script>alert(1)</script>'],
    ['a comment that never ends', '<p>ok</p><!-- <img src=x onerror=alert(1)>'],
    ['a tag that never ends', '<p>ok</p><img src=x onerror=alert(1)'],
    ['math that leaves its namespace', '<p>ok</p><math><mtext><table><mglyph><style><img src onerror=alert(1)></style></table></mtext></math>'],
    ['an unquoted event handler', '<p onclick=alert(1)//>ok</p>'],
    ['a link with a hidden scheme', '<p><a href="java&NewLine;script&colon;alert(1)">ok</a></p>'],
  ])('gives plain text for %s', (_, html) => {
    expect(sanitizeRichTextHtml(html)).toBe('<p>ok</p>')
  })

  it('writes only allowed elements, and the same again when it reads its own output', () => {
    const parts = ['<b>', '</b>', '<ul>', '</ul>', '<ol>', '<li>', '</li>', '<p>', '</p>', '<a href="/x">', '</a>', '<blockquote>', '</blockquote>', '<br>', 'т ', '\n ', '&lt;b&gt;', '<i style="font-weight:700">', '</i>', '<', '"', '<svg>', '</svg>', '<td>']
    let seed = 7
    for (let round = 0; round < 400; round++) {
      let html = ''
      for (let i = 0; i < 24; i++) {
        seed = (seed * 48271) % 2147483647
        html += parts[seed % parts.length]
      }
      const clean = sanitizeRichTextHtml(html)
      expect(sanitizeRichTextHtml(clean), html).toBe(clean)
      // The browser's parser agrees with the structure, so nothing moves when the value is shown.
      const host = document.createElement('div')
      host.innerHTML = clean
      expect(host.innerHTML, html).toBe(clean)
    }
  })

  it.each([
    ['open tags', '<b>'.repeat(60_000)],
    ['open comments', '<!--'.repeat(60_000)],
    ['tags without an end', '<a'.repeat(60_000)],
    ['spaces inside a tag', `<a${' '.repeat(200_000)}`],
    ['closing tags that match nothing', `${'<b>'.repeat(20_000)}${'</i>'.repeat(20_000)}`],
    ['nested lists', '<ul><li>'.repeat(20_000)],
  ])('reads a hostile document with many %s in linear time', (_, html) => {
    const started = performance.now()
    sanitizeRichTextHtml(html)
    expect(performance.now() - started).toBeLessThan(1500)
  })

  it('refuses addresses that leave the site without naming a scheme', () => {
    expect(sanitizeEditorUrl('/\\evil.example')).toBeUndefined()
    expect(sanitizeEditorUrl('\\\\evil.example')).toBeUndefined()
    expect(sanitizeEditorUrl('https://umstack.dev/?a=1&copy=2')).toBe('https://umstack.dev/?a=1&copy=2')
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

    // An owner's error is shown and does not block a submit that could clear it.
    state.sync({ required: true, errorMessage: 'Сервер відхилив текст' })
    expect(state.view.error).toBe('Сервер відхилив текст')
    expect(state.validationMessage).toBe('')

    // Controlled mode does not mutate internal value when owner keeps value fixed
    const controlled = new TextEditorState('te-2', { value: '<p>Locked</p>' })
    expect(controlled.commit('<p>Changed</p>')).toBe('<p>Changed</p>')
    expect(controlled.view.value).toBe('<p>Locked</p>')
  })

  it('undoes typing by word and forgets the history of another document', () => {
    const state = new TextEditorState('te-4', { value: '' })
    const type = (value: string, group: string) => {
      state.commit(value, { group })
      state.sync({ value })
    }
    for (const [value, group] of [['a', 'typing'], ['ab', 'typing'], ['ab ', 'space'], ['ab c', 'typing'], ['ab cd', 'typing']] as const) {
      type(`<p>${value}</p>`, group)
    }
    expect(state.undo()).toBe('<p>ab </p>')
    state.sync({ value: '<p>ab </p>' })
    expect(state.undo()).toBe('')
    state.sync({ value: '' })
    expect(state.redo()).toBe('<p>ab </p>')
    state.sync({ value: '<p>ab </p>' })

    // The owner opens another document. Undo must not write the first one into it.
    state.sync({ value: '<p>Other</p>' })
    expect(state.undo()).toBeUndefined()
    expect(state.view.toolbar.find(item => item.feature === 'undo')!.unavailable).toBe(true)

    // A refused edit leaves nothing to undo either.
    state.commit('<p>Other!</p>')
    state.sync({ value: '<p>Other</p>' })
    expect(state.undo()).toBeUndefined()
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

it('leaves the typed text alone while a controlled owner has not answered yet', () => {
  const root = document.createElement('div')
  root.innerHTML = '<div class="text-editor-surface"></div>'
  const surface = root.firstElementChild!
  const state = new TextEditorState('t', { value: '<p>А</p>' })
  const render = () => syncTextEditor(root, state.view, state)
  render()
  const stop = connectTextEditor(root, state, { render })
  surface.innerHTML = '<p>Аб</p>'
  surface.dispatchEvent(new InputEvent('input', { bubbles: true }))
  render()
  expect(surface.textContent).toBe('Аб')
  // The owner refuses the edit.
  state.sync({ value: '<p>А</p>' })
  render()
  expect(surface.textContent).toBe('А')
  stop()
})
