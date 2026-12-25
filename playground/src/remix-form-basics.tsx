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
        style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '34rem' }}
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
          <TagInput name="emails" type="email" label={`Remix: ${texts.tagLabel}`} description={texts.tagDesc} placeholder={texts.tagPlaceholder} defaultValue={['anna@edu.ua']} required />
        )}
        {kind === 'repeatable-rows' && (
          <RepeatableRows name="team" label={`Remix: ${texts.rowsLabel}`} description={texts.rowsDesc} fields={texts.rowsFields} minRows={1} maxRows={4} defaultValue={[{ name: 'Олена Коваль', role: 'lead' }]} required />
        )}
        {kind === 'cascading-select' && (
          <CascadingSelect label={`Remix: ${texts.cascadeLabel}`} description={texts.cascadeDesc} levels={levels} required />
        )}
        {kind === 'password-field' && (
          <PasswordField name="password" label={`Remix: ${texts.passwordLabel}`} description={texts.passwordDesc} purpose="new-password" rules={texts.passwordRules} required />
        )}
        {kind === 'choice-cards' && (
          <ChoiceCards name="format" label={`Remix: ${texts.choiceLabel}`} options={texts.choiceOptions} defaultValue={['online']} required />
        )}
        {kind === 'survey-grid' && (
          <SurveyGrid name="survey" label={`Remix: ${texts.surveyLabel}`} questions={texts.surveyQuestions} scale={texts.surveyScale} required />
        )}
        {kind === 'rating' && (
          <Rating name="score" label={`Remix: ${texts.ratingLabel}`} max={5} allowClear defaultValue={4} required />
        )}
        {kind === 'unit-field' && (
          <UnitField name="qty" unitName="unit" label={`Remix: ${texts.unitLabel}`} units={texts.units} defaultValue="12.5" defaultUnit="kg" required />
        )}
        {kind === 'ukrainian-name-field' && (
          <UkrainianNameField name="student" label={`Remix: ${texts.ukNameLabel}`} description={texts.ukNameDesc} labels={texts.ukNameLabels} required />
        )}
        {kind === 'address-field' && (
          <AddressField name="address" label={`Remix: ${texts.addressLabel}`} labels={texts.addressLabels} required />
        )}
        {kind === 'consent-field' && (
          <ConsentField name="consent" text={texts.consentText} version={texts.consentVersion} />
        )}
        {kind === 'slug-field' && (
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.875rem' }}>
              <span>{texts.slugTitleLabel}</span>
              <input
                type="text"
                value={slugTitle}
                mix={[on('input', e => { slugTitle = (e.currentTarget as HTMLInputElement).value; void handle.update() })]}
                style={{ padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--um-default-300)' }}
              />
            </label>
            <SlugField name="slug" label={`Remix: ${texts.slugLabel}`} prefix="https://courses.edu.ua/" source={slugTitle} required />
          </div>
        )}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">{texts.submit}</button>
          <button type="reset">{texts.reset}</button>
        </div>
        <p role="status" style="margin:0">{status}</p>
      </form>
    )
  }
}

export function mountRemixFormBasics(container: HTMLElement, kind: FormBasicsSlug) {
  const root = createRoot(container)
  root.render(<RemixFormBasicsDemo kind={kind} />)
  return () => root.dispose()
}
