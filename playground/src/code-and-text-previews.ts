import type {
  UmCodeBlock,
  UmExpandableText,
  UmFormulaViewer,
  UmJsonViewer,
  UmLogViewer,
  UmMarkdownViewer,
} from '@umstack/web'
import {
  sampleCodeSnippet,
  sampleFormulaMatrix,
  sampleFormulaQuadratic,
  sampleFormulaSum,
  sampleJsonPayload,
  sampleLogEntries,
  sampleLongTextEn,
  sampleLongTextUk,
  sampleMarkdownContent,
  ukCodeBlockLabels,
  ukExpandableLabels,
  ukFormulaLabels,
  ukJsonLabels,
  ukLogLabels,
  ukMarkdownLabels,
} from './code-and-text-example-data'
import { getContentLocale } from './i18n'
import { section, showcase } from './showcase'

const wide = 'display:block;inline-size:100%'

function mountRemixAsync(target: HTMLElement, kind: 'json-viewer' | 'log-viewer' | 'code-block' | 'markdown-viewer' | 'formula-viewer' | 'expandable-text') {
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-code-and-text').then(({ mountRemixCodeAndText }) => {
    if (!disposed) dispose = mountRemixCodeAndText(target, kind)
  })
  return () => { disposed = true; dispose?.() }
}

export function jsonViewerPreview(c: HTMLElement) {
  const isUk = getContentLocale() === 'uk'
  c.innerHTML = showcase(
    section(isUk ? 'Інтерактивне дерево JSON' : 'Collapsible JSON tree', `
      <um-json-viewer id="demo-json-main" label="${isUk ? 'Відповідь API' : 'API response'}" default-expand-depth="2" style="${wide}"></um-json-viewer>
    `),
    section(isUk ? 'Некоректний JSON і безпечний вивід HTML' : 'Malformed JSON and untrusted HTML safety', `
      <div style="display:grid;gap:0.75rem;inline-size:100%">
        <um-json-viewer id="demo-json-xss" label="${isUk ? 'Недовірений JSON' : 'Untrusted JSON'}" default-expand-depth="2" style="${wide}"></um-json-viewer>
        <um-json-viewer id="demo-json-invalid" label="${isUk ? 'JSON з помилкою' : 'Malformed JSON'}" source="{invalid: true" style="${wide}"></um-json-viewer>
      </div>
    `),
    section(isUk ? 'Справа наліво (RTL)' : 'Right-to-left (RTL)', `
      <div dir="rtl" style="inline-size:100%">
        <um-json-viewer id="demo-json-rtl" label="${isUk ? 'JSON справа наліво' : 'RTL JSON'}" default-expand-depth="2" style="${wide}"></um-json-viewer>
      </div>
    `),
    section('Remix', '<div id="remix-json-demo" style="inline-size:100%"></div>'),
  )
  const main = c.querySelector<UmJsonViewer>('#demo-json-main')!
  main.value = sampleJsonPayload
  if (isUk) main.labels = ukJsonLabels

  const xss = c.querySelector<UmJsonViewer>('#demo-json-xss')!
  xss.value = { html: '<script>alert(1)</script>', img: '<img src=x onerror=alert(1)>' }
  if (isUk) xss.labels = ukJsonLabels

  const invalid = c.querySelector<UmJsonViewer>('#demo-json-invalid')!
  if (isUk) invalid.labels = ukJsonLabels

  const rtl = c.querySelector<UmJsonViewer>('#demo-json-rtl')!
  rtl.value = { title: 'الجامعة', status: { active: true, students: 1200 } }

  return mountRemixAsync(c.querySelector('#remix-json-demo')!, 'json-viewer')
}

export function logViewerPreview(c: HTMLElement) {
  const isUk = getContentLocale() === 'uk'
  c.innerHTML = showcase(
    section(isUk ? 'Журнал із рівнями, пошуком та автопрокруткою' : 'Live log stream with levels, search, and follow-end', `
      <div style="display:grid;gap:0.75rem;inline-size:100%">
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
          <um-button id="demo-log-add-info" variant="flat" color="primary">${isUk ? 'Додати запис Info' : 'Append info entry'}</um-button>
          <um-button id="demo-log-add-error" variant="flat" color="danger">${isUk ? 'Додати помилку' : 'Append error entry'}</um-button>
        </div>
        <um-log-viewer id="demo-log-main" label="${isUk ? 'Журнал сервера' : 'Server logs'}" style="${wide}"></um-log-viewer>
      </div>
    `),
    section(isUk ? 'Розбір звичайного тексту журналу' : 'Parsed plain-text log input', `
      <um-log-viewer id="demo-log-text" label="${isUk ? 'Журнал збірки' : 'Build log'}" style="${wide}"></um-log-viewer>
    `),
    section('Remix', '<div id="remix-log-demo" style="inline-size:100%"></div>'),
  )
  const main = c.querySelector<UmLogViewer>('#demo-log-main')!
  let entries = [...sampleLogEntries]
  main.entries = entries
  if (isUk) main.labels = ukLogLabels

  c.querySelector('#demo-log-add-info')!.addEventListener('click', () => {
    entries = [...entries, { id: `live-${entries.length + 1}`, level: 'info', timestamp: '09:15:10', source: 'worker', message: isUk ? `Завершено завдання #${entries.length + 1}` : `Completed job #${entries.length + 1}` }]
    main.entries = entries
  })
  c.querySelector('#demo-log-add-error')!.addEventListener('click', () => {
    entries = [...entries, { id: `live-${entries.length + 1}`, level: 'error', timestamp: '09:15:12', source: 'api', message: isUk ? 'Перевищено час очікування відповіді' : 'Upstream gateway timeout', details: '504 Gateway Timeout after 3000ms' }]
    main.entries = entries
  })

  const textViewer = c.querySelector<UmLogViewer>('#demo-log-text')!
  textViewer.setAttribute('text', '09:00:01 [INFO] Starting build\n09:00:02 WARN: Large chunk detected\n09:00:03 ERROR: Missing env var')
  if (isUk) textViewer.labels = ukLogLabels

  return mountRemixAsync(c.querySelector('#remix-log-demo')!, 'log-viewer')
}

export function codeBlockPreview(c: HTMLElement) {
  const isUk = getContentLocale() === 'uk'
  c.innerHTML = showcase(
    section(isUk ? 'Підсвітка, номери рядків і позначені рядки' : 'Highlighted code with line numbers and marked lines', `
      <um-code-block id="demo-code-ts" title="src/release-notes.ts" language="ts" marked-lines="4-5" style="${wide}"></um-code-block>
    `),
    section(isUk ? 'Фрагмент із початковим номером рядка та безпечним HTML' : 'Excerpt with start-line and untrusted HTML payload', `
      <um-code-block id="demo-code-html" title="untrusted.html" language="html" start-line="42" marked-lines="43" style="${wide}"></um-code-block>
    `),
    section('Remix', '<div id="remix-code-demo" style="inline-size:100%"></div>'),
  )
  const ts = c.querySelector<UmCodeBlock>('#demo-code-ts')!
  ts.code = sampleCodeSnippet
  if (isUk) ts.labels = ukCodeBlockLabels

  const html = c.querySelector<UmCodeBlock>('#demo-code-html')!
  html.code = '<div class="notice">\n  <script>alert("never executed")</script>\n  <p>Safe literal source code</p>\n</div>'
  if (isUk) html.labels = ukCodeBlockLabels

  return mountRemixAsync(c.querySelector('#remix-code-demo')!, 'code-block')
}

export function markdownViewerPreview(c: HTMLElement) {
  const isUk = getContentLocale() === 'uk'
  c.innerHTML = showcase(
    section(isUk ? 'Живий безпечний перегляд Markdown' : 'Live untrusted Markdown preview', `
      <div style="display:grid;gap:1rem;inline-size:100%">
        <um-textarea id="demo-md-input" label="${isUk ? 'Вхідний Markdown (недовірений текст)' : 'Untrusted Markdown input'}" min-rows="6" max-rows="12"></um-textarea>
        <um-markdown-viewer id="demo-md-main" label="${isUk ? 'Перегляд Markdown' : 'Markdown preview'}" heading-offset="2" open-links-in-new-tab style="${wide}"></um-markdown-viewer>
      </div>
    `),
    section('Remix', '<div id="remix-md-demo" style="inline-size:100%"></div>'),
  )
  const viewer = c.querySelector<UmMarkdownViewer>('#demo-md-main')!
  viewer.content = sampleMarkdownContent
  if (isUk) viewer.labels = ukMarkdownLabels

  const input = c.querySelector<HTMLElement & { value: string }>('#demo-md-input')!
  input.value = sampleMarkdownContent
  input.addEventListener('um-value-change', event => {
    viewer.content = (event as CustomEvent<{ value: string }>).detail.value
  })

  return mountRemixAsync(c.querySelector('#remix-md-demo')!, 'markdown-viewer')
}

export function formulaViewerPreview(c: HTMLElement) {
  const isUk = getContentLocale() === 'uk'
  c.innerHTML = showcase(
    section(isUk ? 'Блочні формули (нативний MathML)' : 'Block equations (native MathML)', `
      <div style="display:grid;gap:0.75rem;inline-size:100%">
        <um-formula-viewer id="demo-formula-quad" label="${isUk ? 'Квадратне рівняння' : 'Quadratic formula'}" show-copy-button show-source-toggle style="${wide}"></um-formula-viewer>
        <um-formula-viewer id="demo-formula-sum" label="${isUk ? 'Сума квадратів' : 'Sum of squares'}" show-copy-button style="${wide}"></um-formula-viewer>
        <um-formula-viewer id="demo-formula-matrix" label="${isUk ? 'Матриця повороту' : 'Rotation matrix'}" style="${wide}"></um-formula-viewer>
      </div>
    `),
    section(isUk ? 'Вбудована формула та обробка помилок' : 'Inline math and error handling', `
      <div style="display:grid;gap:0.75rem;inline-size:100%">
        <p style="margin:0">${isUk ? 'Енергія спокою визначається як ' : 'Rest energy is given by '}<um-formula-viewer id="demo-formula-inline" display="inline"></um-formula-viewer>.</p>
        <um-formula-viewer id="demo-formula-error" label="${isUk ? 'Формула з помилкою' : 'Invalid formula example'}" style="${wide}"></um-formula-viewer>
      </div>
    `),
    section('Remix', '<div id="remix-formula-demo" style="inline-size:100%"></div>'),
  )
  const quad = c.querySelector<UmFormulaViewer>('#demo-formula-quad')!
  quad.formula = sampleFormulaQuadratic
  const sum = c.querySelector<UmFormulaViewer>('#demo-formula-sum')!
  sum.formula = sampleFormulaSum
  const mat = c.querySelector<UmFormulaViewer>('#demo-formula-matrix')!
  mat.formula = sampleFormulaMatrix
  const inline = c.querySelector<UmFormulaViewer>('#demo-formula-inline')!
  inline.formula = 'E = mc^2'
  const err = c.querySelector<UmFormulaViewer>('#demo-formula-error')!
  err.formula = '\\frac{1}'
  if (isUk) {
    quad.labels = ukFormulaLabels
    sum.labels = ukFormulaLabels
    mat.labels = ukFormulaLabels
    err.labels = ukFormulaLabels
  }

  return mountRemixAsync(c.querySelector('#remix-formula-demo')!, 'formula-viewer')
}

export function expandableTextPreview(c: HTMLElement) {
  const isUk = getContentLocale() === 'uk'
  c.innerHTML = showcase(
    section(isUk ? 'Обмеження за рядками' : 'Line-clamped long text', `
      <div style="max-inline-size:36rem;inline-size:100%">
        <um-expandable-text id="demo-expand-lines" lines="2" label="${isUk ? 'Оголошення факультету' : 'Faculty announcement'}"></um-expandable-text>
      </div>
    `),
    section(isUk ? 'Обмеження за символами (межа слова)' : 'Word-boundary character limit', `
      <div style="max-inline-size:36rem;inline-size:100%">
        <um-expandable-text id="demo-expand-chars" max-chars="120" label="${isUk ? 'Опис курсу' : 'Course overview'}"></um-expandable-text>
      </div>
    `),
    section(isUk ? 'Справа наліво (RTL)' : 'Right-to-left (RTL)', `
      <div dir="rtl" style="max-inline-size:36rem;inline-size:100%">
        <um-expandable-text id="demo-expand-rtl" max-chars="70" label="${isUk ? 'Примітка арабською' : 'Arabic note'}"></um-expandable-text>
      </div>
    `),
    section('Remix', '<div id="remix-expandable-demo" style="inline-size:100%"></div>'),
  )
  const linesEl = c.querySelector<UmExpandableText>('#demo-expand-lines')!
  linesEl.text = isUk ? sampleLongTextUk : sampleLongTextEn
  const charsEl = c.querySelector<UmExpandableText>('#demo-expand-chars')!
  charsEl.text = isUk ? sampleLongTextUk : sampleLongTextEn
  if (isUk) {
    linesEl.labels = ukExpandableLabels
    charsEl.labels = ukExpandableLabels
  }
  const rtlEl = c.querySelector<UmExpandableText>('#demo-expand-rtl')!
  rtlEl.text = 'نشرت كلية الرياضيات التطبيقية المنهج المحدث للفصل الدراسي القادم ويمكن للطلاب تحميل جميع المحاضرات والتمارين مباشرة من بوابة المقرر.'

  return mountRemixAsync(c.querySelector('#remix-expandable-demo')!, 'expandable-text')
}
