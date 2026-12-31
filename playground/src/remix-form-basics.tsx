import { createRoot, on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { AddressField } from '@umstack/remix/address-field'
import { CascadingSelect } from '@umstack/remix/cascading-select'
import { ChoiceCards } from '@umstack/remix/choice-cards'
import { ConsentField } from '@umstack/remix/consent-field'
import { PasswordField } from '@umstack/remix/password-field'
import { Rating } from '@umstack/remix/rating'
import { RepeatableRows } from '@umstack/remix/repeatable-rows'
import { SlugField } from '@umstack/remix/slug-field'
import { SurveyGrid } from '@umstack/remix/survey-grid'
import { TagInput } from '@umstack/remix/tag-input'
import { UkrainianNameField } from '@umstack/remix/ukrainian-name-field'
import { UnitField } from '@umstack/remix/unit-field'
import { createAcademicLevels, formBasicsTexts } from './form-basics-examples'

export type FormBasicsSlug =
  | 'tag-input' | 'repeatable-rows' | 'cascading-select' | 'password-field'
  | 'choice-cards' | 'survey-grid' | 'rating' | 'unit-field'
  | 'ukrainian-name-field' | 'address-field' | 'consent-field' | 'slug-field'

function RemixFormBasicsDemo(handle: Handle<{ kind: FormBasicsSlug }>) {
  const texts = formBasicsTexts()
  const levels = createAcademicLevels(texts.uk)
  let status = texts.notSubmitted
  let slugTitle = texts.slugDefaultTitle

  return () => {
    const { kind } = handle.props
    return (
      <form
        class="fb-demo-stack"
        mix={[
          on('submit', event => {
            event.preventDefault()
            const entries = [...new FormData(event.currentTarget as HTMLFormElement).entries()]
              .map(([k, v]) => `${k}=${String(v)}`)
              .join(', ')
            status = `${texts.submitted}: ${entries || '—'}`
            void handle.update()
          }),
          on('reset', () => {
            slugTitle = texts.slugDefaultTitle
            status = texts.notSubmitted
            void handle.update()
          }),
        ]}
      >
        {kind === 'tag-input' && (
          <TagInput labels={texts.labels.tagInput} name="emails" type="email" label={`Remix: ${texts.tagLabel}`} description={texts.tagDesc} placeholder={texts.tagPlaceholder} defaultValue={['anna@edu.ua']} required />
        )}
        {kind === 'repeatable-rows' && (
          <RepeatableRows labels={texts.labels.repeatableRows} name="team" label={`Remix: ${texts.rowsLabel}`} description={texts.rowsDesc} fields={texts.rowsFields} minRows={1} maxRows={4} defaultValue={texts.rowsDefault} required />
        )}
        {kind === 'cascading-select' && (
          <CascadingSelect labels={texts.labels.cascadingSelect} label={`Remix: ${texts.cascadeLabel}`} description={texts.cascadeDesc} levels={levels} required />
        )}
        {kind === 'password-field' && (
          <PasswordField labels={texts.labels.passwordField} name="password" label={`Remix: ${texts.passwordLabel}`} description={texts.passwordDesc} purpose="new-password" rules={texts.passwordRules} required />
        )}
        {kind === 'choice-cards' && (
          <ChoiceCards labels={texts.labels.choiceCards} name="format" label={`Remix: ${texts.choiceLabel}`} options={texts.choiceOptions} defaultValue={['online']} required />
        )}
        {kind === 'survey-grid' && (
          <SurveyGrid labels={texts.labels.surveyGrid} name="survey" label={`Remix: ${texts.surveyLabel}`} questions={texts.surveyQuestions} scale={texts.surveyScale} required />
        )}
        {kind === 'rating' && (
          <Rating labels={texts.labels.rating} name="score" label={`Remix: ${texts.ratingLabel}`} max={5} allowClear defaultValue={4} required />
        )}
        {kind === 'unit-field' && (
          <UnitField labels={texts.labels.unitField} name="qty" unitName="unit" label={`Remix: ${texts.unitLabel}`} units={texts.units} defaultValue="12.5" defaultUnit="kg" required />
        )}
        {kind === 'ukrainian-name-field' && (
          <UkrainianNameField labels={texts.labels.ukrainianNameField} name="student" label={`Remix: ${texts.ukNameLabel}`} description={texts.ukNameDesc} required />
        )}
        {kind === 'address-field' && (
          <AddressField labels={texts.labels.addressField} name="address" label={`Remix: ${texts.addressLabel}`} required />
        )}
        {kind === 'consent-field' && (
          <ConsentField labels={texts.labels.consentField} name="consent" text={texts.consentText} version={texts.consentVersion} />
        )}
        {kind === 'slug-field' && (
          <div class="fb-demo-stack">
            <label class="fb-demo-title">
              <span>{texts.slugTitleLabel}</span>
              <input
                type="text"
                value={slugTitle}
                mix={[on('input', e => { slugTitle = (e.currentTarget as HTMLInputElement).value; void handle.update() })]}
              />
            </label>
            <SlugField labels={texts.labels.slugField} name="slug" label={`Remix: ${texts.slugLabel}`} prefix="https://courses.edu.ua/" source={slugTitle} required />
          </div>
        )}
        <div class="fb-demo-actions">
          <button type="submit">{texts.submit}</button>
          <button type="reset">{texts.reset}</button>
        </div>
        <p class="fb-demo-note" role="status">{status}</p>
      </form>
    )
  }
}

export function mountRemixFormBasics(container: HTMLElement, kind: FormBasicsSlug) {
  const root = createRoot(container)
  root.render(<RemixFormBasicsDemo kind={kind} />)
  return () => root.dispose()
}
