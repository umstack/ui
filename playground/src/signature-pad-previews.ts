import { formatSignature, signatureToPng } from '@umstack/core'
import type { UmSignaturePad } from '@umstack/web'
import { getContentLocale } from './i18n'
import { grid, section, showcase } from './showcase'
import { signaturePadTexts } from './signature-pad-texts'

const en = {
  consent: 'School trip consent',
  statement: 'I allow my child to join the trip to the Lviv planetarium on 14 September.',
  notQualified: 'A drawn or typed signature here is a picture. It is not a qualified electronic signature.',
  save: 'Save consent',
  reset: 'Start again',
  svg: 'Download SVG',
  png: 'Download PNG',
  unsaved: 'Consent not saved',
  saved: 'Consent saved.',
  nothing: 'Sign first, then download the picture.',
  resize: 'Resize',
  resizeHelp: 'Drag the corner of the frame. The signature scales with the pad and stays sharp.',
  themes: 'Themes',
  light: 'Light',
  dark: 'Dark',
  variants: 'Variants',
  states: 'States',
  empty: 'Required',
  error: 'With error',
  errorMessage: 'This signature does not match the one on file. Sign again',
  disabled: 'Disabled',
  readOnly: 'Read only',
}

const uk: typeof en = {
  consent: 'Згода на шкільну екскурсію',
  statement: 'Дозволяю дитині поїхати на екскурсію до львівського планетарію 14 вересня.',
  notQualified: 'Намальований чи введений тут підпис — це зображення. Він не є кваліфікованим електронним підписом (КЕП).',
  save: 'Зберегти згоду',
  reset: 'Почати знову',
  svg: 'Завантажити SVG',
  png: 'Завантажити PNG',
  unsaved: 'Згоду не збережено',
  saved: 'Згоду збережено.',
  nothing: 'Спершу підпишіть, потім завантажте зображення.',
  resize: 'Зміна розміру',
  resizeHelp: 'Потягніть за кут рамки. Підпис масштабується разом із полем і лишається чітким.',
  themes: 'Теми',
  light: 'Світла',
  dark: 'Темна',
  variants: 'Варіанти',
  states: 'Стани',
  empty: 'Обов’язковий',
  error: 'З помилкою',
  errorMessage: 'Підпис не збігається зі збереженим зразком. Підпишіться ще раз',
  disabled: 'Вимкнений',
  readOnly: 'Лише для читання',
}

/** A signature drawn earlier, as an application would load it. */
const saved = formatSignature({
  kind: 'drawn',
  path: 'M96 104Q96 104 112 74Q128 44 140 42Q152 40 142 74Q132 108 128 116Q124 124 138 104Q152 84 160 86Q168 88 166 100Q164 112 178 98Q192 84 200 88Q208 92 208 102Q208 112 226 94Q244 76 250 58Q256 40 248 74Q240 108 246 110Q252 112 268 98Q284 84 290 92Q296 100 306 102Q316 104 340 92L384 78M108 126Q108 126 210 122Q312 118 346 112L380 106',
})

function download(content: Blob, name: string) {
  const url = URL.createObjectURL(content)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // The browser reads the address after the click handler returns.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function signaturePadPreview(c: HTMLElement) {
  const ukrainian = getContentLocale() === 'uk'
  const text = ukrainian ? uk : en
  const shared = signaturePadTexts()
  const pad = (label: string, attributes = '') => `<um-signature-pad label="${label}" ${attributes}></um-signature-pad>`
  const frame = 'box-sizing:border-box;padding:1rem;border-radius:var(--um-radius-medium);background:var(--um-background);color:var(--um-foreground)'

  c.innerHTML = showcase(
    section(text.consent, `<um-form style="display:grid;gap:1rem;inline-size:100%;max-inline-size:30rem">
        <p style="margin:0">${text.statement}</p>
        ${pad(shared.label, `id="consent-signature" name="signature" description="${shared.description}" required`)}
        <p style="margin:0;font-size:var(--um-font-size-small)">${text.notQualified}</p>
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
          <um-button type="submit" color="primary">${text.save}</um-button>
          <um-button type="reset">${text.reset}</um-button>
          <um-button type="button" variant="flat" data-download="svg">${text.svg}</um-button>
          <um-button type="button" variant="flat" data-download="png">${text.png}</um-button>
        </div>
      </um-form><output aria-live="polite">${text.unsaved}</output>`),
    section(text.resize, `<p style="margin:0">${text.resizeHelp}</p>
      <div style="resize:horizontal;overflow:auto;box-sizing:border-box;padding:0.75rem;inline-size:20rem;min-inline-size:12rem;max-inline-size:100%;border:1px dashed var(--um-default-400)">
        ${pad(text.resize, 'data-saved')}
      </div>`),
    section(text.themes, grid([
      `<div data-theme="light" style="${frame}">${pad(text.light, 'data-saved')}</div>`,
      `<div data-theme="dark" style="${frame}">${pad(text.dark, 'data-saved')}</div>`,
    ].join(''))),
    section(text.variants, grid(['flat', 'bordered', 'faded'].map(variant => pad(variant, `variant="${variant}"`)).join(''))),
    section(text.states, grid([
      pad(text.empty, 'required'),
      pad(text.error, `data-saved error-message="${text.errorMessage}"`),
      pad(text.disabled, 'data-saved disabled'),
      pad(text.readOnly, 'data-saved readonly'),
    ].join(''))),
    section('Remix', '<div id="remix-signature-pad-demo" style="inline-size:100%"></div>'),
  )
  for (const element of c.querySelectorAll<UmSignaturePad>('um-signature-pad')) {
    element.labels = shared.labels
    if (element.hasAttribute('data-saved')) element.value = saved
  }

  const consent = c.querySelector<UmSignaturePad>('#consent-signature')!
  const output = c.querySelector('output')!
  const form = c.querySelector('um-form')!
  form.addEventListener('um-submit', event => {
    event.preventDefault()
    const data = (event as CustomEvent<{ data: FormData }>).detail.data
    output.textContent = `${text.saved} ${shared.describe(data.get('signature'))}`
  })
  form.addEventListener('reset', () => { output.textContent = text.unsaved })
  form.addEventListener('click', event => {
    const format = event.target instanceof Element && event.target.closest<HTMLElement>('[data-download]')?.dataset.download
    if (!format) return
    if (!consent.value) output.textContent = text.nothing
    else if (format === 'svg') download(new Blob([consent.value], { type: 'image/svg+xml' }), 'signature.svg')
    else void signatureToPng(consent.value).then(image => { if (image) download(image, 'signature.png') })
  })

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-signature-pad').then(({ mountRemixSignaturePad }) => {
    if (!disposed) dispose = mountRemixSignaturePad(c.querySelector('#remix-signature-pad-demo')!)
  })
  return () => {
    disposed = true
    dispose?.()
  }
}
