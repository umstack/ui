import type { FormWizardValues, UmCodeField, UmFormWizard, UmMarkdownEditor, UmTextEditor } from '@umstack/web'
import { getContentLocale } from './i18n'
import { section, showcase } from './showcase'
import {
  codeFieldExample,
  formWizardExample,
  markdownEditorExample,
  textEditorExample,
} from './wizard-and-editors-example-data'

const fullWidth = 'display:block;inline-size:100%;min-inline-size:0'

export function textEditorPreview(c: HTMLElement) {
  const uk = getContentLocale() === 'uk'
  const text = (en: string, ua: string) => (uk ? ua : en)
  const ex = textEditorExample()

  c.innerHTML = showcase(
    section(text('Small text editor in a form', 'Невеликий текстовий редактор у формі'), `
      <form id="te-form" style="display:grid;gap:0.75rem;inline-size:100%">
        <um-text-editor id="te-main" name="announcement" required style="${fullWidth}"></um-text-editor>
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
          <button type="submit">${ex.submit}</button>
          <button type="reset">${ex.reset}</button>
          <button type="button" id="te-paste-xss">${ex.pasteUnsafe}</button>
        </div>
        <output id="te-output"></output>
      </form>
    `),
    section(text('Right to left & read-only', 'Справа наліво та лише для читання'), `
      <div dir="rtl" style="inline-size:100%">
        <um-text-editor id="te-rtl" readonly style="${fullWidth}"></um-text-editor>
      </div>
    `),
    section('Remix', '<div id="remix-te-demo" style="inline-size:100%"></div>'),
  )

  const main = c.querySelector<UmTextEditor>('#te-main')!
  main.setAttribute('label', ex.label)
  main.setAttribute('description', ex.description)
  main.setAttribute('placeholder', ex.placeholder)
  main.labels = ex.labels
  main.value = ex.defaultValue

  const rtl = c.querySelector<UmTextEditor>('#te-rtl')!
  rtl.setAttribute('label', text('Published note (read-only RTL)', 'Опублікована нотатка (RTL, лише читання)'))
  rtl.labels = ex.labels
  rtl.value = ex.defaultValue

  const output = c.querySelector<HTMLOutputElement>('#te-output')!
  c.querySelector('#te-form')!.addEventListener('submit', event => {
    event.preventDefault()
    const data = new FormData(event.currentTarget as HTMLFormElement)
    output.textContent = `${text('The form sends', 'Форма надсилає')}: ${String(data.get('announcement') ?? '')}`
  })
  c.querySelector('#te-paste-xss')!.addEventListener('click', () => {
    const surface = main.querySelector<HTMLElement>('.text-editor-surface')
    if (!surface) return
    surface.focus()
    const paste = new Event('paste', { bubbles: true, cancelable: true })
    Object.defineProperty(paste, 'clipboardData', {
      value: {
        getData: (type: string) => type === 'text/html'
          ? '<p style="color:red" onclick="alert(1)"><script>alert(1)</script><b>Очищено!</b> <a href="javascript:alert(2)">небезпечне</a></p>'
          : '',
      },
    })
    surface.dispatchEvent(paste)
    output.textContent = `${text('Left after cleaning', 'Залишилося після очищення')}: ${main.value}`
  })

  let disposed = false
  let disposeRemix: (() => void) | undefined
  void import('./remix-wizard-and-editors').then(({ mountRemixTextEditor }) => {
    if (!disposed) disposeRemix = mountRemixTextEditor(c.querySelector('#remix-te-demo')!)
  })
  return () => { disposed = true; disposeRemix?.() }
}

export function markdownEditorPreview(c: HTMLElement) {
  const uk = getContentLocale() === 'uk'
  const text = (en: string, ua: string) => (uk ? ua : en)
  const ex = markdownEditorExample()

  c.innerHTML = showcase(
    section(text('Split write & safe preview', 'Редактор і безпечний перегляд поруч'), `
      <um-markdown-editor id="md-main" name="syllabus" rows="8" required style="${fullWidth}"></um-markdown-editor>
      <output id="md-status"></output>
    `),
    section(text('Right to left', 'Справа наліво'), `
      <div dir="rtl" style="inline-size:100%">
        <um-markdown-editor id="md-rtl" default-mode="write" rows="5" style="${fullWidth}"></um-markdown-editor>
      </div>
    `),
    section('Remix', '<div id="remix-md-demo" style="inline-size:100%"></div>'),
  )

  const main = c.querySelector<UmMarkdownEditor>('#md-main')!
  main.setAttribute('label', ex.label)
  main.setAttribute('description', ex.description)
  main.labels = ex.labels
  main.value = ex.defaultValue

  const rtl = c.querySelector<UmMarkdownEditor>('#md-rtl')!
  rtl.setAttribute('label', text('RTL Markdown notes', 'Нотатки Markdown (RTL)'))
  rtl.labels = ex.labels
  rtl.value = ex.defaultValue

  const status = c.querySelector<HTMLOutputElement>('#md-status')!
  main.addEventListener('um-mode-change', event => {
    status.textContent = `${text('Mode', 'Режим')}: ${(event as CustomEvent<{ mode: string }>).detail.mode}`
  })

  let disposed = false
  let disposeRemix: (() => void) | undefined
  void import('./remix-wizard-and-editors').then(({ mountRemixMarkdownEditor }) => {
    if (!disposed) disposeRemix = mountRemixMarkdownEditor(c.querySelector('#remix-md-demo')!)
  })
  return () => { disposed = true; disposeRemix?.() }
}

export function codeFieldPreview(c: HTMLElement) {
  const uk = getContentLocale() === 'uk'
  const text = (en: string, ua: string) => (uk ? ua : en)
  const ex = codeFieldExample()

  c.innerHTML = showcase(
    section(text('Live JSON diagnostics & line numbers', 'Номери рядків і жива перевірка JSON'), `
      <um-code-field id="cf-main" name="config" language="json" rows="6" required style="${fullWidth}"></um-code-field>
    `),
    section(text('Valid read-only snippet (RTL label)', 'Правильний код лише для читання (на сторінці справа наліво)'), `
      <div dir="rtl" style="inline-size:100%">
        <um-code-field id="cf-rtl" language="json" rows="5" readonly style="${fullWidth}"></um-code-field>
      </div>
    `),
    section(text('Tab indents, Escape leaves', 'Tab додає відступ, Escape відпускає клавішу'), `
      <um-code-field id="cf-tab" language="json" rows="5" indent-with-tab style="${fullWidth}"></um-code-field>
    `),
    section(text('5,000 lines', '5000 рядків'), `
      <um-code-field id="cf-long" language="log" rows="8" style="${fullWidth}"></um-code-field>
    `),
    section('Remix', '<div id="remix-cf-demo" style="inline-size:100%"></div>'),
  )

  const main = c.querySelector<UmCodeField>('#cf-main')!
  main.setAttribute('label', ex.label)
  main.setAttribute('description', ex.description)
  main.labels = ex.labels
  main.value = ex.invalidJson
  main.diagnostics = ex.validateJson(ex.invalidJson)
  main.addEventListener('um-value-change', event => {
    const val = (event as CustomEvent<{ value: string }>).detail.value
    main.diagnostics = ex.validateJson(val)
  })

  const rtl = c.querySelector<UmCodeField>('#cf-rtl')!
  rtl.setAttribute('label', text('Read-only configuration', 'Конфігурація лише для читання'))
  rtl.labels = ex.labels
  rtl.value = ex.sampleJson

  const tab = c.querySelector<UmCodeField>('#cf-tab')!
  tab.setAttribute('label', text('Course configuration with Tab', 'Конфігурація з клавішею Tab'))
  tab.labels = ex.labels
  tab.value = ex.sampleJson

  const long = c.querySelector<UmCodeField>('#cf-long')!
  long.setAttribute('label', text('Import log', 'Журнал імпорту'))
  long.labels = ex.labels
  long.value = Array.from({ length: 5000 }, (_, index) => `${text('Student', 'Студент')} ${index + 1}: OK`).join('\n')
  long.diagnostics = [{ line: 4200, column: 1, severity: 'warning', message: text('This student was imported twice.', 'Цього студента імпортовано двічі.') }]

  let disposed = false
  let disposeRemix: (() => void) | undefined
  void import('./remix-wizard-and-editors').then(({ mountRemixCodeField }) => {
    if (!disposed) disposeRemix = mountRemixCodeField(c.querySelector('#remix-cf-demo')!)
  })
  return () => { disposed = true; disposeRemix?.() }
}

export function formWizardPreview(c: HTMLElement) {
  const uk = getContentLocale() === 'uk'
  const text = (en: string, ua: string) => (uk ? ua : en)
  const ex = formWizardExample()

  c.innerHTML = showcase(
    section(text('Multi-step registration with per-step errors and saved draft', 'Покрокова реєстрація з помилками кроків і чернеткою'), `
      <um-form-wizard id="fw-main" draft-key="playground-web-wizard" style="${fullWidth}">
        <div data-wizard-step="student" style="display:grid;gap:0.5rem">
          <label>${ex.fields.fullName} <input name="fullName" required placeholder="${text('Olena Koval', 'Олена Коваль')}"></label>
          <label>${ex.fields.email} <input name="email" type="email" required placeholder="olena@example.com"></label>
        </div>
        <div data-wizard-step="course" style="display:grid;gap:0.5rem">
          <label>${ex.fields.group} <input name="group" required placeholder="${text('MA-11', 'МА-11')}"></label>
          <label>${ex.fields.track}
            <select name="track">
              <option value="frontend">Frontend</option>
              <option value="backend">Backend</option>
            </select>
          </label>
        </div>
        <div data-wizard-step="notes" style="display:grid;gap:0.5rem">
          <label>${ex.fields.notes} <textarea name="notes" rows="3"></textarea></label>
          <label>${text('Access code (never kept in the draft)', 'Код доступу (не потрапляє до чернетки)')} <input name="accessCode" autocomplete="one-time-code"></label>
        </div>
      </um-form-wizard>
      <output id="fw-output"></output>
    `),
    section('Remix', '<div id="remix-fw-demo" style="inline-size:100%"></div>'),
  )

  const main = c.querySelector<UmFormWizard>('#fw-main')!
  main.setAttribute('label', ex.label)
  main.steps = ex.steps
  main.labels = ex.labels
  main.validateStep = ex.validateStep

  const output = c.querySelector<HTMLOutputElement>('#fw-output')!
  main.addEventListener('um-complete', event => {
    output.textContent = `${text('Submitted', 'Надіслано')}: ${JSON.stringify((event as CustomEvent<{ values: FormWizardValues }>).detail.values)}`
  })

  let disposed = false
  let disposeRemix: (() => void) | undefined
  void import('./remix-wizard-and-editors').then(({ mountRemixFormWizard }) => {
    if (!disposed) disposeRemix = mountRemixFormWizard(c.querySelector('#remix-fw-demo')!)
  })
  return () => { disposed = true; disposeRemix?.() }
}
