import type { DiffViewerResult, UmDiffViewer } from '@umstack/web'
import { diffExample, longDocuments, ukrainianDiffLabels } from './diff-viewer-example-data'
import { getContentLocale } from './i18n'
import { section, showcase } from './showcase'

const texts = {
  en: {
    edit: 'Edit a text and see what changed', before: 'Old text', after: 'New text', editor: 'Changes in the course rules',
    ukrainian: 'Ukrainian text in one column', long: 'Long documents', longName: 'Changes in a long document', compare: 'Compare two texts of 950,000 characters',
    ready: 'Nothing is compared until you press the button.', done: (result: string) => `Finished: ${result}`,
    limit: 'Above the size limit', same: 'Equal texts', rtl: 'Right-to-left text', all: 'Without folding or view buttons',
  },
  uk: {
    edit: 'Змініть текст і перегляньте відмінності', before: 'Старий текст', after: 'Новий текст', editor: 'Зміни в правилах курсу',
    ukrainian: 'Український текст в одній колонці', long: 'Довгі документи', longName: 'Зміни в довгому документі', compare: 'Порівняти два тексти по 950 000 символів',
    ready: 'Порівняння почнеться після натискання кнопки.', done: (result: string) => `Готово: ${result}`,
    limit: 'Понад обмеження розміру', same: 'Однакові тексти', rtl: 'Текст справа наліво', all: 'Без згортання та кнопок вигляду',
  },
}

const wide = 'display:block;inline-size:100%'

export function diffViewerPreview(c: HTMLElement) {
  const locale = getContentLocale()
  const text = texts[locale]
  const example = diffExample()
  c.innerHTML = showcase(
    section(text.edit, `
      <div style="display:grid;gap:1rem;inline-size:100%">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:1rem">
          <um-textarea id="diff-oldText" label="${text.before}" min-rows="6" max-rows="10"></um-textarea>
          <um-textarea id="diff-newText" label="${text.after}" min-rows="6" max-rows="10"></um-textarea>
        </div>
        <um-diff-viewer id="diff-editor" label="${text.editor}" style="${wide}"></um-diff-viewer>
      </div>`),
    section(text.ukrainian, `<um-diff-viewer id="diff-ukrainian" lang="uk" label="Зміни в правилах курсу українською" default-view="unified" style="${wide}"></um-diff-viewer>`),
    section(text.long, `
      <div style="display:grid;gap:0.75rem;justify-items:start;inline-size:100%">
        <um-button id="diff-compare" variant="flat">${text.compare}</um-button>
        <output id="diff-result">${text.ready}</output>
        <div id="diff-long-panel" style="inline-size:100%" hidden><um-diff-viewer id="diff-long" label="${text.longName}" style="${wide}"></um-diff-viewer></div>
      </div>`),
    section(text.limit, `<um-diff-viewer id="diff-limit" label="${text.limit}" max-length="200" style="${wide}"></um-diff-viewer>`),
    section(text.same, `<um-diff-viewer id="diff-same" label="${text.same}" style="${wide}"></um-diff-viewer>`),
    section(text.all, `<um-diff-viewer id="diff-all" label="${text.all}" context="Infinity" hide-view-switch style="${wide}"></um-diff-viewer>`),
    section(text.rtl, `<div dir="rtl" style="inline-size:100%"><um-diff-viewer id="diff-rtl" text-lang="ar" label="${text.rtl}" style="${wide}"></um-diff-viewer></div>`),
    section('Remix', '<div id="remix-diff-viewer-demo" style="inline-size:100%"></div>'),
  )

  const viewer = (id: string) => c.querySelector<UmDiffViewer>(`#diff-${id}`)!
  const fill = (id: string, oldText: string, newText: string, labels = example.labels) => {
    Object.assign(viewer(id), { labels, oldText, newText })
  }
  for (const side of ['oldText', 'newText'] as const) {
    const field = c.querySelector<HTMLElement & { value: string }>(`um-textarea#diff-${side}`)!
    field.value = example[side]
    field.addEventListener('um-value-change', event => {
      viewer('editor')[side] = (event as CustomEvent<{ value: string }>).detail.value
    })
  }
  fill('editor', example.oldText, example.newText)
  const ukrainian = diffExample('uk')
  fill('ukrainian', ukrainian.oldText, ukrainian.newText, ukrainianDiffLabels)
  fill('limit', example.oldText, example.newText)
  fill('same', example.oldText, example.oldText)
  fill('all', example.oldText, example.newText)
  fill('rtl', 'يبدأ الدرس الساعة التاسعة.\nالقاعة رقم 214.', 'يبدأ الدرس الساعة العاشرة.\nالقاعة رقم 214.\nأحضر كتابك.')

  const result = c.querySelector<HTMLOutputElement>('#diff-result')!
  c.querySelector('#diff-compare')!.addEventListener('click', () => {
    const long = longDocuments()
    c.querySelector<HTMLElement>('#diff-long-panel')!.hidden = false
    fill('long', long.oldText, long.newText)
  })
  viewer('long').addEventListener('um-compare', event => {
    const { detail } = event as CustomEvent<DiffViewerResult>
    if (detail.status === 'compared' && detail.changes) result.textContent = text.done(`${detail.changes} / −${detail.removed} / +${detail.added}`)
  })

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-diff-viewer').then(({ mountRemixDiffViewer }) => {
    if (!disposed) dispose = mountRemixDiffViewer(c.querySelector('#remix-diff-viewer-demo')!)
  })
  return () => { disposed = true; dispose?.() }
}
