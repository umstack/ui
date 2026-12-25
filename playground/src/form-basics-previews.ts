import type {
  UmCascadingSelect,
  UmChoiceCards,
  UmPasswordField,
  UmRepeatableRows,
  UmSlugField,
  UmSurveyGrid,
  UmUnitField,
} from '@umstack/web'
import './form-basics-previews.css'
import { createAcademicLevels, formBasicsTexts } from './form-basics-examples'
import type { FormBasicsSlug } from './remix-form-basics'
import { section, showcase } from './showcase'

function mountRemixSection(container: HTMLElement, kind: FormBasicsSlug): () => void {
  let disposed = false
  let dispose: (() => void) | undefined
  const mountTarget = container.querySelector<HTMLElement>(`#remix-${kind}-demo`)
  if (mountTarget) {
    void import('./remix-form-basics').then(({ mountRemixFormBasics }) => {
      if (!disposed) dispose = mountRemixFormBasics(mountTarget, kind)
    })
  }
  return () => {
    disposed = true
    dispose?.()
  }
}

function wireFormStatus(container: HTMLElement, texts: ReturnType<typeof formBasicsTexts>) {
  const form = container.querySelector<HTMLFormElement>('form.fb-demo-form')
  const out = container.querySelector<HTMLElement>('p.fb-demo-status')
  if (!form || !out) return
  out.textContent = texts.notSubmitted
  form.addEventListener('submit', event => {
    event.preventDefault()
    const summary = [...new FormData(form).entries()].map(([k, v]) => `${k}=${String(v)}`).join(', ')
    out.textContent = `${texts.submitted}: ${summary || '—'}`
  })
  form.addEventListener('reset', () => {
    out.textContent = texts.notSubmitted
  })
}

function setLabels(container: HTMLElement, tag: string, labels: object | undefined) {
  for (const field of container.querySelectorAll<HTMLElement & { labels: object | undefined }>(tag)) field.labels = labels
}

function formWrap(inner: string, texts: ReturnType<typeof formBasicsTexts>) {
  return `<form class="fb-demo-form fb-demo-stack">
    ${inner}
    <div class="fb-demo-actions">
      <um-button type="submit" color="primary">${texts.submit}</um-button>
      <um-button type="reset" variant="flat">${texts.reset}</um-button>
    </div>
    <p class="fb-demo-status fb-demo-note" role="status"></p>
  </form>`
}

export function tagInputPreview(c: HTMLElement) {
  const t = formBasicsTexts()
  c.innerHTML = showcase(
    section(t.nativeForm, formWrap(
      `<um-tag-input name="emails" type="email" label="${t.tagLabel}" description="${t.tagDesc}" placeholder="${t.tagPlaceholder}" default-value='["anna@edu.ua"]' required></um-tag-input>`,
      t,
    )),
    section(t.states, `<div class="fb-demo-stack">
      <um-tag-input label="${t.disabled}" variant="bordered" default-value='["locked@edu.ua"]' disabled></um-tag-input>
      <um-tag-input label="${t.readOnly}" variant="bordered" default-value='["fixed@edu.ua","second@edu.ua"]' readonly></um-tag-input>
    </div>`),
    section('Remix', '<div id="remix-tag-input-demo" class="fb-demo-stack"></div>'),
  )
  setLabels(c, 'um-tag-input', t.labels.tagInput)
  wireFormStatus(c, t)
  return mountRemixSection(c, 'tag-input')
}

export function repeatableRowsPreview(c: HTMLElement) {
  const t = formBasicsTexts()
  c.innerHTML = showcase(
    section(t.nativeForm, formWrap(
      `<um-repeatable-rows id="rr-web" name="team" label="${t.rowsLabel}" description="${t.rowsDesc}" min-rows="1" max-rows="4" required></um-repeatable-rows>`,
      t,
    )),
    section('Remix', '<div id="remix-repeatable-rows-demo" class="fb-demo-stack"></div>'),
  )
  const el = c.querySelector<UmRepeatableRows>('#rr-web')!
  el.fields = t.rowsFields
  el.defaultValue = t.rowsDefault
  setLabels(c, 'um-repeatable-rows', t.labels.repeatableRows)
  wireFormStatus(c, t)
  return mountRemixSection(c, 'repeatable-rows')
}

export function cascadingSelectPreview(c: HTMLElement) {
  const t = formBasicsTexts()
  c.innerHTML = showcase(
    section(t.nativeForm, formWrap(
      `<um-cascading-select id="cs-web" label="${t.cascadeLabel}" description="${t.cascadeDesc}" required></um-cascading-select>`,
      t,
    )),
    section('Remix', '<div id="remix-cascading-select-demo" class="fb-demo-stack"></div>'),
  )
  const el = c.querySelector<UmCascadingSelect>('#cs-web')!
  el.levels = createAcademicLevels(t.uk)
  setLabels(c, 'um-cascading-select', t.labels.cascadingSelect)
  wireFormStatus(c, t)
  return mountRemixSection(c, 'cascading-select')
}

export function passwordFieldPreview(c: HTMLElement) {
  const t = formBasicsTexts()
  c.innerHTML = showcase(
    section(t.nativeForm, formWrap(
      `<um-password-field id="pw-web" name="password" purpose="new-password" label="${t.passwordLabel}" description="${t.passwordDesc}" required></um-password-field>`,
      t,
    )),
    section(t.states, `<div class="fb-demo-stack">
      <um-password-field label="${t.disabled}" variant="bordered" disabled></um-password-field>
    </div>`),
    section('Remix', '<div id="remix-password-field-demo" class="fb-demo-stack"></div>'),
  )
  const el = c.querySelector<UmPasswordField>('#pw-web')!
  el.rules = t.passwordRules
  setLabels(c, 'um-password-field', t.labels.passwordField)
  wireFormStatus(c, t)
  return mountRemixSection(c, 'password-field')
}

export function choiceCardsPreview(c: HTMLElement) {
  const t = formBasicsTexts()
  c.innerHTML = showcase(
    section(t.nativeForm, formWrap(
      `<um-choice-cards id="cc-single" name="format" label="${t.choiceLabel}" required></um-choice-cards>
       <um-choice-cards id="cc-multi" name="extras" selection-mode="multiple" label="${t.variants}"></um-choice-cards>`,
      t,
    )),
    section('Remix', '<div id="remix-choice-cards-demo" class="fb-demo-stack"></div>'),
  )
  const single = c.querySelector<UmChoiceCards>('#cc-single')!
  single.options = t.choiceOptions
  single.defaultValue = ['online']
  const multi = c.querySelector<UmChoiceCards>('#cc-multi')!
  multi.options = t.choiceOptions
  setLabels(c, 'um-choice-cards', t.labels.choiceCards)
  wireFormStatus(c, t)
  return mountRemixSection(c, 'choice-cards')
}

export function surveyGridPreview(c: HTMLElement) {
  const t = formBasicsTexts()
  c.innerHTML = showcase(
    section(t.nativeForm, formWrap(
      `<um-survey-grid id="sg-web" name="survey" label="${t.surveyLabel}" required></um-survey-grid>`,
      t,
    )),
    section('Remix', '<div id="remix-survey-grid-demo" class="fb-demo-stack"></div>'),
  )
  const el = c.querySelector<UmSurveyGrid>('#sg-web')!
  el.questions = t.surveyQuestions
  el.scale = t.surveyScale
  setLabels(c, 'um-survey-grid', t.labels.surveyGrid)
  wireFormStatus(c, t)
  return mountRemixSection(c, 'survey-grid')
}

export function ratingPreview(c: HTMLElement) {
  const t = formBasicsTexts()
  c.innerHTML = showcase(
    section(t.nativeForm, formWrap(
      `<um-rating name="stars" label="${t.ratingLabel}" max="5" default-value="4" allow-clear required></um-rating>
       <um-rating name="nps" variant="number" label="${t.ratingNumberLabel}" max="10" default-value="8"></um-rating>`,
      t,
    )),
    section('Remix', '<div id="remix-rating-demo" class="fb-demo-stack"></div>'),
  )
  setLabels(c, 'um-rating', t.labels.rating)
  wireFormStatus(c, t)
  return mountRemixSection(c, 'rating')
}

export function unitFieldPreview(c: HTMLElement) {
  const t = formBasicsTexts()
  c.innerHTML = showcase(
    section(t.nativeForm, formWrap(
      `<um-unit-field id="uf-select" name="qty" unit-name="unit" label="${t.unitLabel}" default-value="12.5" default-unit="kg" required></um-unit-field>
       <um-unit-field name="area" unit-name="areaUnit" label="${t.unitFixedLabel}" unit="m2" unit-symbol="m²" unit-label="${t.uk ? 'квадратних метрів' : 'square metres'}" default-value="48" variant="bordered"></um-unit-field>`,
      t,
    )),
    section('Remix', '<div id="remix-unit-field-demo" class="fb-demo-stack"></div>'),
  )
  const el = c.querySelector<UmUnitField>('#uf-select')!
  el.units = t.units
  setLabels(c, 'um-unit-field', t.labels.unitField)
  wireFormStatus(c, t)
  return mountRemixSection(c, 'unit-field')
}

export function ukrainianNameFieldPreview(c: HTMLElement) {
  const t = formBasicsTexts()
  c.innerHTML = showcase(
    section(t.nativeForm, formWrap(
      `<um-ukrainian-name-field name="student" label="${t.ukNameLabel}" description="${t.ukNameDesc}" required></um-ukrainian-name-field>`,
      t,
    )),
    section('Remix', '<div id="remix-ukrainian-name-field-demo" class="fb-demo-stack"></div>'),
  )
  setLabels(c, 'um-ukrainian-name-field', t.labels.ukrainianNameField)
  wireFormStatus(c, t)
  return mountRemixSection(c, 'ukrainian-name-field')
}

export function addressFieldPreview(c: HTMLElement) {
  const t = formBasicsTexts()
  c.innerHTML = showcase(
    section(t.nativeForm, formWrap(
      `<um-address-field name="address" label="${t.addressLabel}" required></um-address-field>`,
      t,
    )),
    section('Remix', '<div id="remix-address-field-demo" class="fb-demo-stack"></div>'),
  )
  setLabels(c, 'um-address-field', t.labels.addressField)
  wireFormStatus(c, t)
  return mountRemixSection(c, 'address-field')
}

export function consentFieldPreview(c: HTMLElement) {
  const t = formBasicsTexts()
  c.innerHTML = showcase(
    section(t.nativeForm, formWrap(
      `<um-consent-field name="consent" text="${t.consentText}" version="${t.consentVersion}"></um-consent-field>`,
      t,
    )),
    section('Remix', '<div id="remix-consent-field-demo" class="fb-demo-stack"></div>'),
  )
  setLabels(c, 'um-consent-field', t.labels.consentField)
  wireFormStatus(c, t)
  return mountRemixSection(c, 'consent-field')
}

export function slugFieldPreview(c: HTMLElement) {
  const t = formBasicsTexts()
  c.innerHTML = showcase(
    section(t.nativeForm, formWrap(
      `<label class="fb-demo-title">
         <span>${t.slugTitleLabel}</span>
         <input id="slug-source-web" type="text" value="${t.slugDefaultTitle}" />
       </label>
       <um-slug-field id="sl-web" name="slug" label="${t.slugLabel}" prefix="https://courses.edu.ua/" source="${t.slugDefaultTitle}" required></um-slug-field>`,
      t,
    )),
    section('Remix', '<div id="remix-slug-field-demo" class="fb-demo-stack"></div>'),
  )
  const sourceInput = c.querySelector<HTMLInputElement>('#slug-source-web')!
  const slugEl = c.querySelector<UmSlugField>('#sl-web')!
  sourceInput.addEventListener('input', () => { slugEl.setAttribute('source', sourceInput.value) })
  setLabels(c, 'um-slug-field', t.labels.slugField)
  wireFormStatus(c, t)
  return mountRemixSection(c, 'slug-field')
}
