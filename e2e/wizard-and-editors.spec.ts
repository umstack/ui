import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview'

/** Puts the caret into the text, `offset` characters from its start. */
async function placeCaret(surface: Locator, text: string, offset: number, endText = text, endOffset = offset) {
  await surface.evaluate((node, place) => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
    const range = document.createRange()
    for (let current = walker.nextNode(); current; current = walker.nextNode()) {
      const { data } = current as Text
      if (data.includes(place.text)) range.setStart(current, data.indexOf(place.text) + place.offset)
      if (data.includes(place.endText)) range.setEnd(current, data.indexOf(place.endText) + place.endOffset)
    }
    ;(node as HTMLElement).focus()
    const selection = document.getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
  }, { text, offset, endText, endOffset })
}

const paste = (surface: Locator, html: string, plain = '') => surface.evaluate((node, data) => {
  const clipboardData = new DataTransfer()
  clipboardData.setData('text/html', data.html)
  clipboardData.setData('text/plain', data.plain)
  node.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
}, { html, plain })

/**
 * jsdom has no editing engine, layout, or default actions of keys. These tests cover what only a browser shows:
 * typing, Enter and Backspace, native undo, the caret, drag and drop, scrolling, and submission with Enter.
 */
test.describe('TextEditor', () => {
  const open = async (page: Page, value?: string) => {
    await new ComponentPreview(page).open('text-editor')
    const editor = page.locator('#te-main')
    if (value !== undefined) await editor.evaluate((node, html) => { (node as HTMLElement & { value: string }).value = html }, value)
    const surface = editor.locator('.text-editor-surface')
    await expect(surface).toBeVisible()
    return { editor, surface, html: () => editor.evaluate(node => (node as HTMLElement & { value: string }).value) }
  }

  test('types into an empty editor, splits and joins paragraphs', async ({ page }) => {
    const { surface, html } = await open(page, '')
    await surface.click()
    await page.keyboard.type('Перший')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Другий')
    await expect.poll(html).toBe('<p>Перший</p><p>Другий</p>')
    await placeCaret(surface, 'Другий', 0) // The Home key scrolls the page on a Mac.
    await page.keyboard.press('Backspace')
    await page.keyboard.type(', ')
    await expect.poll(html).toBe('<p>Перший, Другий</p>')
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('Backspace')
    await expect.poll(html).toBe('')
    await expect(surface).toHaveAttribute('data-empty', 'true')
  })

  test('formats a selection over several paragraphs, and undoes and redoes it with the caret in place', async ({ page }) => {
    const { editor, surface, html } = await open(page, '<p>Перший</p><p>Другий</p><p>Третій</p>')
    await placeCaret(surface, 'Перший', 3, 'Третій', 3)
    await page.keyboard.press('ControlOrMeta+b')
    await expect.poll(html).toBe('<p>Пер<strong>ший</strong></p><p><strong>Другий</strong></p><p><strong>Тре</strong>тій</p>')
    await expect(editor.locator('[data-editor-feature="bold"]')).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('ControlOrMeta+z')
    await expect.poll(html).toBe('<p>Перший</p><p>Другий</p><p>Третій</p>')
    await page.keyboard.press('ControlOrMeta+Shift+z')
    await expect.poll(html).toContain('<strong>Другий</strong>')
  })

  test('turns bold on at the caret for the text typed next', async ({ page }) => {
    const { surface, html } = await open(page, '<p>Курс </p>')
    await placeCaret(surface, 'Курс', 4)
    await page.keyboard.press('ControlOrMeta+b')
    await page.keyboard.type('права')
    await page.keyboard.press('ControlOrMeta+b')
    await page.keyboard.type('!')
    await expect.poll(html).toContain('Курс<strong>права</strong>!')
  })

  test('undoes a whole word at a time, and does not return to an older document', async ({ page }) => {
    const { surface, html } = await open(page, '<p>А</p>')
    await placeCaret(surface, 'А', 1)
    await page.keyboard.type(' один два')
    await page.keyboard.press('ControlOrMeta+z')
    await expect.poll(html).not.toContain('два')
    await expect.poll(html).toContain('один')
    for (let count = 0; count < 5; count++) await page.keyboard.press('ControlOrMeta+z')
    await expect.poll(html).toBe('<p>А</p>')
  })

  test('works with lists in lists: Enter adds an item, Enter in an empty item leaves the list', async ({ page }) => {
    const { surface, html } = await open(page, '<ul><li>Один<ul><li>Вкладений</li></ul></li></ul>')
    await placeCaret(surface, 'Вкладений', 9)
    await page.keyboard.press('Enter')
    await page.keyboard.type('Ще')
    await expect.poll(html).toBe('<ul><li>Один<ul><li>Вкладений</li><li>Ще</li></ul></li></ul>')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Після')
    await expect.poll(html).toMatch(/<\/ul><p>Після<\/p>$/)
  })

  test('keeps the caret in a controlled editor', async ({ page }) => {
    await new ComponentPreview(page).open('text-editor')
    const surface = page.locator('#remix-te-demo .text-editor-surface')
    await expect(surface).toBeVisible()
    const first = await surface.evaluate(node => node.textContent!.slice(0, 4))
    await placeCaret(surface, first, 2)
    await page.keyboard.type('абв')
    await expect(surface).toContainText(`${first.slice(0, 2)}абв${first.slice(2)}`)
  })

  test('cleans HTML from Google Docs, from Word, and from an attacker', async ({ page }) => {
    let dialogs = 0
    page.on('dialog', dialog => { dialogs++; void dialog.dismiss() })
    const { editor, surface, html } = await open(page, '')
    await surface.click()
    await paste(surface, '<meta charset="utf-8"><b style="font-weight:normal" id="docs-internal-guid-1"><p dir="ltr"><span style="font-weight:400">Звичайний </span><span style="font-weight:700">жирний</span></p></b>')
    await expect.poll(html).toBe('<p>Звичайний <strong>жирний</strong></p>')
    await page.keyboard.press('ControlOrMeta+a')
    await paste(surface, `<p class=MsoListParagraph style='mso-list:l0 level1 lfo1'><!--[if !supportLists]--><span style='mso-list:Ignore'>·</span><!--[endif]-->Перший</p><p class=MsoListParagraph style='mso-list:l0 level1 lfo1'><!--[if !supportLists]--><span style='mso-list:Ignore'>·</span><!--[endif]-->Другий</p>`)
    await expect.poll(html).toBe('<ul><li>Перший</li><li>Другий</li></ul>')
    await editor.evaluate(node => { (node as HTMLElement & { value: string }).value = '' }) // Text pasted over a list stays in the list.
    await surface.click()
    await paste(surface, '<img src=x onerror=alert(1)><svg onload=alert(2)></svg><a href="java&#10;script:alert(3)">x</a><iframe srcdoc="<script>parent.alert(4)</script>"></iframe>')
    await expect.poll(html).toBe('<p>x</p>')
    expect(await surface.locator('img, svg, iframe, a').count()).toBe(0)
    expect(dialogs).toBe(0)
  })

  test('moves dragged text, and cleans text dropped from outside', async ({ page }) => {
    const { surface, html } = await open(page, '<p>Один</p>')
    await surface.evaluate(node => {
      const { right, top, height } = node.querySelector('p')!.getBoundingClientRect()
      const dataTransfer = new DataTransfer()
      dataTransfer.setData('text/html', '<b onclick="alert(1)">Два</b><script>alert(2)</script>')
      node.dispatchEvent(new DragEvent('drop', { dataTransfer, clientX: right - 1, clientY: top + height / 2, bubbles: true, cancelable: true }))
    })
    await expect.poll(html).toContain('<strong>Два</strong>')
    expect(await html()).not.toContain('alert')
  })

  test('shows the placeholder without moving the caret, and leaves the editor with Tab', async ({ page }) => {
    const { editor, surface } = await open(page, '')
    await surface.click()
    const height = (await surface.boundingBox())!.height
    await page.keyboard.type('А')
    expect((await surface.boundingBox())!.height).toBe(height)
    await page.keyboard.press('Tab')
    await expect(editor.locator(':focus')).toHaveCount(0)
  })

  test('takes the user to an empty required editor on submit', async ({ page }) => {
    const { surface } = await open(page, '')
    await page.locator('#te-form button[type="submit"]').click()
    await expect(surface).toBeFocused()
    await expect(page.locator('#te-output')).toBeEmpty()
  })

  test('has large enough buttons, and cleans the paste of the demo', async ({ page }) => {
    const { editor } = await open(page)
    for (const button of await editor.locator('.text-editor-tool').all()) {
      const box = (await button.boundingBox())!
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24)
    }
    await page.locator('#te-paste-xss').click()
    await expect(page.locator('#te-output')).toContainText('<strong>Очищено!</strong>')
    await expect(page.locator('#te-output')).not.toContainText('javascript:')
  })
})

test.describe('MarkdownEditor', () => {
  test('formats with the native undo, keeps the caret, and leaves with Tab', async ({ page }) => {
    await new ComponentPreview(page).open('markdown-editor')
    const editor = page.locator('#md-main')
    const textarea = editor.locator('.markdown-editor-textarea')
    await textarea.fill('Привіт світ')
    await textarea.evaluate((node: HTMLTextAreaElement) => node.setSelectionRange(0, 6))
    await page.keyboard.press('ControlOrMeta+b')
    await expect(textarea).toHaveValue('**Привіт** світ')
    await expect(editor.locator('.markdown-editor-preview-content strong')).toHaveText('Привіт')
    await page.keyboard.press('ControlOrMeta+z')
    await expect(textarea).toHaveValue('Привіт світ')
    await textarea.press('Tab')
    await expect(textarea).not.toBeFocused()
  })

  test('opens the text when a hidden empty field stops the submit', async ({ page }) => {
    await new ComponentPreview(page).open('markdown-editor')
    const editor = page.locator('#md-main')
    await editor.locator('.markdown-editor-textarea').fill('')
    await editor.locator('[data-markdown-mode="preview"]').click()
    await expect(editor.locator('.markdown-editor-write-pane')).toBeHidden()
    await editor.evaluate(node => (node as HTMLElement & { reportValidity(): boolean }).reportValidity())
    await expect(editor.locator('.markdown-editor-write-pane')).toBeVisible()
  })
})

test.describe('CodeField', () => {
  const top = (locator: Locator) => locator.evaluate(node => node.getBoundingClientRect().top)

  test('marks the right line, goes to a problem, and scrolls the numbers with 5,000 lines', async ({ page }) => {
    await new ComponentPreview(page).open('code-field')
    const field = page.locator('#cf-long')
    const textarea = field.locator('.code-field-textarea')
    // The numbers must not make the field as tall as the text.
    expect((await field.boundingBox())!.height).toBeLessThan(500)
    await field.locator('.code-field-diagnostic-button').click()
    await expect(textarea).toBeFocused()
    await expect(field.locator('.code-field-cursor')).toContainText('4200')
    const box = (await textarea.boundingBox())!
    const marker = field.locator('.code-field-marker[data-kind="warning"]')
    await expect.poll(async () => await top(marker) >= box.y && await top(marker) < box.y + box.height).toBe(true)

    const started = Date.now()
    await page.keyboard.type('abcdefghij')
    await expect(textarea).toHaveValue(/abcdefghij/)
    expect(Date.now() - started).toBeLessThan(2000)
  })

  test('gives Tab back after Escape', async ({ page }) => {
    await new ComponentPreview(page).open('code-field')
    const textarea = page.locator('#cf-tab .code-field-textarea')
    await textarea.click()
    await textarea.evaluate((node: HTMLTextAreaElement) => node.setSelectionRange(0, 0))
    await page.keyboard.press('Tab')
    await expect(textarea).toHaveValue(/^ {2}\{/)
    await expect(textarea).toBeFocused()
    await page.keyboard.press('Escape')
    await page.keyboard.press('Tab')
    await expect(textarea).not.toBeFocused()
  })
})

test.describe('FormWizard', () => {
  test('goes through the steps with Enter, moves the focus, and keeps answers', async ({ page }) => {
    await new ComponentPreview(page).open('form-wizard')
    const wizard = page.locator('#fw-main')
    const name = wizard.locator('[name="fullName"]')
    await name.press('Enter')
    await expect(wizard.locator('.form-wizard-errors')).toBeVisible()
    await expect(wizard.locator('.form-wizard-step[data-error="true"]')).toHaveCount(1)
    await expect(name).toBeFocused()

    await name.fill('Олена Коваль')
    await wizard.locator('[name="email"]').fill('olena@example.com')
    await wizard.locator('[name="email"]').press('Enter')
    const course = wizard.locator('[data-wizard-step="course"]')
    await expect(course).toBeVisible()
    await expect(course).toBeFocused()
    await wizard.locator('[data-wizard-action="previous"]').click()
    await expect(name).toHaveValue('Олена Коваль')
  })

  test('does not submit on a double click, and offers the draft after a reload without the code', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('form-wizard')
    const wizard = page.locator('#fw-main')
    await wizard.locator('[name="fullName"]').fill('Олена Коваль')
    await wizard.locator('[name="email"]').fill('olena@example.com')
    await wizard.locator('[data-wizard-action="next"]').click()
    await wizard.locator('[name="group"]').fill('МА-11')
    await wizard.locator('[data-wizard-action="next"]').dblclick()
    await expect(wizard.locator('[data-wizard-step="notes"]')).toBeVisible()
    await expect(page.locator('#fw-output')).toBeEmpty()

    await wizard.locator('[name="accessCode"]').fill('918273')
    await wizard.locator('[name="notes"]').fill('Вечірня група')
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('918273')
    await page.reload()
    await wizard.locator('[data-wizard-action="restore-draft"]').click()
    await expect(wizard.locator('[data-wizard-step="notes"]')).toBeFocused()
    await expect(wizard.locator('[name="notes"]')).toHaveValue('Вечірня група')
    await wizard.locator('[data-wizard-action="submit"]').click()
    await expect(page.locator('#fw-output')).toContainText('olena@example.com')
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('wizard-draft:playground-web')
  })
})
