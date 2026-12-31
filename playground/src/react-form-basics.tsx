/** @jsxImportSource react */
import { useState } from 'react'
import { AddressField } from '@umstack/react/address-field'
import { CascadingSelect } from '@umstack/react/cascading-select'
import { ChoiceCards } from '@umstack/react/choice-cards'
import { ConsentField } from '@umstack/react/consent-field'
import { PasswordField } from '@umstack/react/password-field'
import { Rating } from '@umstack/react/rating'
import { RepeatableRows } from '@umstack/react/repeatable-rows'
import { SlugField } from '@umstack/react/slug-field'
import { SurveyGrid } from '@umstack/react/survey-grid'
import { TagInput } from '@umstack/react/tag-input'
import { UkrainianNameField } from '@umstack/react/ukrainian-name-field'
import { UnitField } from '@umstack/react/unit-field'
import { createAcademicLevels, formBasicsTexts } from './form-basics-examples'
import type { FormBasicsSlug } from './remix-form-basics'

export function ReactFormBasicsDemo({ kind }: { kind: FormBasicsSlug }) {
  const [t] = useState(formBasicsTexts)
  const [levels] = useState(() => createAcademicLevels(t.uk))
  const [status, setStatus] = useState(t.notSubmitted)
  const [slugTitle, setSlugTitle] = useState(t.slugDefaultTitle)

  return (
    <form
      className="fb-demo-stack"
      onSubmit={event => {
        event.preventDefault()
        const summary = [...new FormData(event.currentTarget).entries()]
          .map(([k, v]) => `${k}=${String(v)}`)
          .join(', ')
        setStatus(`${t.submitted}: ${summary || '—'}`)
      }}
      onReset={() => {
        setSlugTitle(t.slugDefaultTitle)
        setStatus(t.notSubmitted)
      }}
    >
      {kind === 'tag-input' && (
        <TagInput labels={t.labels.tagInput} name="emails" type="email" label={`React: ${t.tagLabel}`} description={t.tagDesc} placeholder={t.tagPlaceholder} defaultValue={['anna@edu.ua']} required />
      )}
      {kind === 'repeatable-rows' && (
        <RepeatableRows labels={t.labels.repeatableRows} name="team" label={`React: ${t.rowsLabel}`} description={t.rowsDesc} fields={t.rowsFields} minRows={1} maxRows={4} defaultValue={t.rowsDefault} required />
      )}
      {kind === 'cascading-select' && (
        <CascadingSelect labels={t.labels.cascadingSelect} label={`React: ${t.cascadeLabel}`} description={t.cascadeDesc} levels={levels} required />
      )}
      {kind === 'password-field' && (
        <PasswordField labels={t.labels.passwordField} name="password" label={`React: ${t.passwordLabel}`} description={t.passwordDesc} purpose="new-password" rules={t.passwordRules} required />
      )}
      {kind === 'choice-cards' && (
        <ChoiceCards labels={t.labels.choiceCards} name="format" label={`React: ${t.choiceLabel}`} options={t.choiceOptions} defaultValue={['online']} required />
      )}
      {kind === 'survey-grid' && (
        <SurveyGrid labels={t.labels.surveyGrid} name="survey" label={`React: ${t.surveyLabel}`} questions={t.surveyQuestions} scale={t.surveyScale} required />
      )}
      {kind === 'rating' && (
        <Rating labels={t.labels.rating} name="score" label={`React: ${t.ratingLabel}`} max={5} allowClear defaultValue={4} required />
      )}
      {kind === 'unit-field' && (
        <UnitField labels={t.labels.unitField} name="qty" unitName="unit" label={`React: ${t.unitLabel}`} units={t.units} defaultValue="12.5" defaultUnit="kg" required />
      )}
      {kind === 'ukrainian-name-field' && (
        <UkrainianNameField labels={t.labels.ukrainianNameField} name="student" label={`React: ${t.ukNameLabel}`} description={t.ukNameDesc} required />
      )}
      {kind === 'address-field' && (
        <AddressField labels={t.labels.addressField} name="address" label={`React: ${t.addressLabel}`} required />
      )}
      {kind === 'consent-field' && (
        <ConsentField labels={t.labels.consentField} name="consent" text={t.consentText} version={t.consentVersion} />
      )}
      {kind === 'slug-field' && (
        <div className="fb-demo-stack">
          <label className="fb-demo-title">
            <span>{t.slugTitleLabel}</span>
            <input
              type="text"
              value={slugTitle}
              onChange={e => setSlugTitle(e.target.value)}
            />
          </label>
          <SlugField labels={t.labels.slugField} name="slug" label={`React: ${t.slugLabel}`} prefix="https://courses.edu.ua/" source={slugTitle} required />
        </div>
      )}
      <div className="fb-demo-actions">
        <button type="submit">{t.submit}</button>
        <button type="reset">{t.reset}</button>
      </div>
      <p className="fb-demo-note" role="status">{status}</p>
    </form>
  )
}
